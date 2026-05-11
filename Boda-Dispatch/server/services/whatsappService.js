const axios = require("axios");

const API_VERSION = "v22.0";

const BASE_URL = `https://graph.facebook.com/${API_VERSION}`;

async function sendTextMessage(to, message) {
  try {
    const response = await axios.post(
      `${BASE_URL}/${process.env.META_PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to,
        text: {
          body: message,
        },
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.META_ACCESS_TOKEN}`,
          "Content-Type": "application/json",
        },
      }
    );

    return response.data;
  } catch (error) {
    console.error(
      "WhatsApp send message error:",
      error.response?.data || error.message
    );

    throw error;
  }
}

async function sendUrgencyList(to) {
  try {
    const response = await axios.post(
      `${BASE_URL}/${process.env.META_PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: "whatsapp",

        to,

        type: "interactive",

        interactive: {
          type: "list",

          body: {
            text: "Choose delivery urgency",
          },

          action: {
            button: "Select urgency",

            sections: [
              {
                title: "Delivery Options",

                rows: [
                  {
                    id: "standard",
                    title: "Standard",
                    description: "Under 2 hours",
                  },

                  {
                    id: "express",
                    title: "Express",
                    description: "Under 45 minutes",
                  },

                  {
                    id: "scheduled",
                    title: "Scheduled",
                    description: "Time agreed later",
                  },
                ],
              },
            ],
          },
        },
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.META_ACCESS_TOKEN}`,
          "Content-Type": "application/json",
        },
      }
    );

    return response.data;
  } catch (error) {
    console.error(
      "WhatsApp urgency list error:",
      error.response?.data || error.message
    );

    throw error;
  }
}

module.exports = {
  sendText: sendTextMessage,
  sendUrgencyList,
};