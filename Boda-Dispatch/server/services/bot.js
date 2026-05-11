const { v4: uuidv4 } = require("uuid");

const db = require("../db");

const {
  sendText,
  sendUrgencyList,
} = require("./whatsappService");

// --- Helpers --------------------------------------------------------------

function generateReferenceCode() {
  return `BD-${Math.floor(10000 + Math.random() * 90000)}`;
}

// --- Persistence helpers --------------------------------------------------

function findOrCreateCustomer(waPhone, profileName) {
  let customer = db
    .prepare(
      `
      SELECT * FROM customers
      WHERE wa_phone = ?
    `
    )
    .get(waPhone);

  if (customer) return customer;

  const id = uuidv4();

  db.prepare(
    `
    INSERT INTO customers (
      id,
      wa_phone,
      profile_name
    )
    VALUES (?, ?, ?)
  `
  ).run(id, waPhone, profileName || null);

  db.prepare(
    `
    INSERT INTO conversations (
      id,
      customer_id,
      state
    )
    VALUES (?, ?, 'awaiting_pickup')
  `
  ).run(uuidv4(), id);

  return db
    .prepare(
      `
      SELECT * FROM customers
      WHERE id = ?
    `
    )
    .get(id);
}

function getConversation(customerId) {
  return db
    .prepare(
      `
      SELECT * FROM conversations
      WHERE customer_id = ?
    `
    )
    .get(customerId);
}

function setState(customerId, state) {
  db.prepare(
    `
    UPDATE conversations
    SET
      state = ?,
      updated_at = datetime('now'),
      last_message_at = datetime('now')
    WHERE customer_id = ?
  `
  ).run(state, customerId);
}

function updateDraft(customerId, patch) {
  const convo = getConversation(customerId);

  const currentDraft = JSON.parse(
    convo.draft_data || "{}"
  );

  const updatedDraft = {
    ...currentDraft,
    ...patch,
  };

  db.prepare(
    `
    UPDATE conversations
    SET
      draft_data = ?,
      updated_at = datetime('now')
    WHERE customer_id = ?
  `
  ).run(
    JSON.stringify(updatedDraft),
    customerId
  );
}

function clearDraft(customerId) {
  db.prepare(
    `
    UPDATE conversations
    SET draft_data = '{}'
    WHERE customer_id = ?
  `
  ).run(customerId);
}

function logMessage(
  customerId,
  direction,
  body,
  rawPayload,
  messageType = "text"
) {
  db.prepare(
    `
    INSERT INTO messages (
      customer_id,
      direction,
      message_type,
      body,
      raw_payload
    )
    VALUES (?, ?, ?, ?, ?)
  `
  ).run(
    customerId,
    direction,
    messageType,
    body,
    JSON.stringify(rawPayload || null)
  );
}

function createDelivery(customerId, draft) {
  const id = uuidv4();

  const referenceCode = generateReferenceCode();

  db.prepare(
    `
    INSERT INTO deliveries (
      id,
      customer_id,
      reference_code,
      pickup_location,
      dropoff_location,
      recipient_name,
      recipient_phone,
      package_description,
      urgency,
      status
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
  `
  ).run(
    id,
    customerId,
    referenceCode,
    draft.pickup_location,
    draft.dropoff_location,
    draft.recipient_name,
    draft.recipient_phone,
    draft.package_description,
    draft.urgency
  );

  return db
    .prepare(
      `
      SELECT *
      FROM deliveries
      WHERE id = ?
    `
    )
    .get(id);
}

// --- Validation -----------------------------------------------------------

function looksLikePhone(str) {
  return (
    typeof str === "string" &&
    /^[0-9+\-\s]{7,20}$/.test(str)
  );
}

function looksValidText(str) {
  return (
    typeof str === "string" &&
    str.trim().length >= 2
  );
}

// --- Conversation handler -------------------------------------------------

async function handleIncoming(message, contact) {
  const waPhone = message.from;

  const profileName = contact?.profile?.name;

  const customer = findOrCreateCustomer(
    waPhone,
    profileName
  );

  let userText = null;

  let listChoiceId = null;

  // Handle text
  if (message.type === "text") {
    userText = message.text?.body?.trim();
  }

  // Handle interactive list
  else if (message.type === "interactive") {
    const i = message.interactive;

    if (i?.type === "list_reply") {
      listChoiceId = i.list_reply.id;

      userText = i.list_reply.title;
    }
  }

  // Handle unsupported types
  else {
    const reply =
      "I can only process text messages right now. Please type your response.";

    await sendText(waPhone, reply);

    logMessage(
      customer.id,
      "inbound",
      `[${message.type}]`,
      message,
      message.type
    );

    logMessage(
      customer.id,
      "outbound",
      reply
    );

    return;
  }

  logMessage(
    customer.id,
    "inbound",
    userText,
    message
  );

  // Restart flow
  if (
    userText &&
    /^(restart|start over|reset)$/i.test(userText)
  ) {
    clearDraft(customer.id);

    setState(
      customer.id,
      "awaiting_pickup"
    );

    const reply =
      "Okay, let's start over.\n\nWhere is the pickup location?";

    await sendText(waPhone, reply);

    logMessage(
      customer.id,
      "outbound",
      reply
    );

    return;
  }

  const convo = getConversation(customer.id);

  const draft = JSON.parse(
    convo.draft_data || "{}"
  );

  switch (convo.state) {
    case "awaiting_pickup": {
      if (!looksValidText(userText)) {
        const reply =
          "Please enter a valid pickup location.";

        await sendText(waPhone, reply);

        logMessage(
          customer.id,
          "outbound",
          reply
        );

        return;
      }

      updateDraft(customer.id, {
        pickup_location: userText,
      });

      setState(
        customer.id,
        "awaiting_dropoff"
      );

      const reply =
        "Great. Where is the drop-off location?";

      await sendText(waPhone, reply);

      logMessage(
        customer.id,
        "outbound",
        reply
      );

      return;
    }

    case "awaiting_dropoff": {
      updateDraft(customer.id, {
        dropoff_location: userText,
      });

      setState(
        customer.id,
        "awaiting_recipient_name"
      );

      const reply =
        "What is the recipient's full name?";

      await sendText(waPhone, reply);

      logMessage(
        customer.id,
        "outbound",
        reply
      );

      return;
    }

    case "awaiting_recipient_name": {
      updateDraft(customer.id, {
        recipient_name: userText,
      });

      setState(
        customer.id,
        "awaiting_recipient_phone"
      );

      const reply =
        "What is the recipient's phone number?";

      await sendText(waPhone, reply);

      logMessage(
        customer.id,
        "outbound",
        reply
      );

      return;
    }

    case "awaiting_recipient_phone": {
      if (!looksLikePhone(userText)) {
        const reply =
          "Please enter a valid phone number.";

        await sendText(waPhone, reply);

        logMessage(
          customer.id,
          "outbound",
          reply
        );

        return;
      }

      updateDraft(customer.id, {
        recipient_phone: userText,
      });

      setState(
        customer.id,
        "awaiting_package"
      );

      const reply =
        "Describe the package briefly.";

      await sendText(waPhone, reply);

      logMessage(
        customer.id,
        "outbound",
        reply
      );

      return;
    }

    case "awaiting_package": {
      updateDraft(customer.id, {
        package_description: userText,
      });

      setState(
        customer.id,
        "awaiting_urgency"
      );

      await sendUrgencyList(waPhone);

      logMessage(
        customer.id,
        "outbound",
        "[interactive list: urgency]"
      );

      return;
    }

    case "awaiting_urgency": {
      const urgency =
        listChoiceId || userText;

      updateDraft(customer.id, {
        urgency,
      });

      setState(
        customer.id,
        "confirming"
      );

      const updatedConvo = getConversation(
        customer.id
      );

      const finalDraft = JSON.parse(
        updatedConvo.draft_data
      );

      const reply =
        `Please confirm your delivery request:\n\n` +
        `Pickup: ${finalDraft.pickup_location}\n` +
        `Drop-off: ${finalDraft.dropoff_location}\n` +
        `Recipient: ${finalDraft.recipient_name}\n` +
        `Phone: ${finalDraft.recipient_phone}\n` +
        `Package: ${finalDraft.package_description}\n` +
        `Urgency: ${finalDraft.urgency}\n\n` +
        `Reply "yes" to confirm or "restart" to start over.`;

      await sendText(waPhone, reply);

      logMessage(
        customer.id,
        "outbound",
        reply
      );

      return;
    }

    case "confirming": {
      if (/^y(es)?$/i.test(userText || "")) {
        const delivery = createDelivery(
          customer.id,
          draft
        );

        clearDraft(customer.id);

        setState(
          customer.id,
          "complete"
        );

        const reply =
          `Request received ✅\n\n` +
          `A rider will be assigned shortly.\n\n` +
          `Reference: ${delivery.reference_code}`;

        await sendText(waPhone, reply);

        logMessage(
          customer.id,
          "outbound",
          reply
        );

        return;
      }

      const reply =
        `Reply "yes" to confirm or "restart" to start over.`;

      await sendText(waPhone, reply);

      logMessage(
        customer.id,
        "outbound",
        reply
      );

      return;
    }

    case "complete":
    default: {
      const reply =
        `Welcome back to Boda Dispatch 🚴\n\n` +
        `To create a new delivery request, type "restart".`;

      await sendText(waPhone, reply);

      logMessage(
        customer.id,
        "outbound",
        reply
      );

      return;
    }
  }
}

module.exports = {
  findOrCreateCustomer,
  getConversation,
  setState,
  updateDraft,
  clearDraft,
  logMessage,
  createDelivery,
  handleIncoming,
};