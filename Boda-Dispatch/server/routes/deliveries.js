const express = require("express");

const db = require("../db");
const DELIVERIES_STATUSES = require("../routes/deliveries");

const router = express.Router();

// -----------------------------------------------------
// GET /api/deliveries
// Pagination + search + status filter
// -----------------------------------------------------
router.get("/", (req, res) => {
  const {
    page = 1,
    pageSize = 10,
    search = "",
    status,
  } = req.query;

  const offset = (page - 1) * pageSize;

  const params = [];
  let where = `WHERE 1=1`;

  // Status filter
  if (status) {
    where += ` AND status = ?`;
    params.push(status);
  }

  // Search filter
  if (search) {
    where += `
      AND (
        pickup_location LIKE ?
        OR dropoff_location LIKE ?
        OR recipient_name LIKE ?
        OR recipient_phone LIKE ?
        OR reference_code LIKE ?
      )
    `;
    const q = `%${search}%`;
    params.push(q, q, q, q, q);
  }

  // Total count
  const total = db
    .prepare(
      `
      SELECT COUNT(*) as count
      FROM deliveries
      ${where}
    `
    )
    .get(...params).count;

  // Data query
  const deliveries = db
    .prepare(
      `
      SELECT *
      FROM deliveries
      ${where}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `
    )
    .all(...params, pageSize, offset);

  res.json({
    total,
    page: Number(page),
    pageSize: Number(pageSize),
    deliveries,
  });
});

// -----------------------------------------------------
// GET /api/deliveries/:id
// Includes customer + messages (conversation log)
// -----------------------------------------------------
router.get("/:id", (req, res) => {
  const { id } = req.params;

  const delivery = db
    .prepare(
      `
      SELECT d.*, c.wa_phone, c.profile_name
      FROM deliveries d
      JOIN customers c ON c.id = d.customer_id
      WHERE d.id = ?
    `
    )
    .get(id);

  if (!delivery) {
    return res.status(404).json({
      error: "Delivery not found",
    });
  }

  const messages = db
    .prepare(
      `
      SELECT *
      FROM messages
      WHERE customer_id = ?
      ORDER BY created_at ASC
    `
    )
    .all(delivery.customer_id);

  res.json({
    delivery,
    messages,
  });
});

// -----------------------------------------------------
// PATCH /api/deliveries/:id
// Update status or assigned rider
// -----------------------------------------------------
router.patch("/:id", (req, res) => {
  const { id } = req.params;
  const { status, assigned_rider } = req.body;

  const delivery = db
    .prepare(
      `SELECT * FROM deliveries WHERE id = ?`
    )
    .get(id);

  if (!delivery) {
    return res.status(404).json({
      error: "Delivery not found",
    });
  }

  const updates = {};
  const params = [];

  // Validate status
  if (status) {
    if (!DELIVERIES_STATUSES.includes(status)) {
      return res.status(400).json({
        error: "Invalid status",
        validStatuses: DELIVERIES_STATUSES,
      });
    }
    updates.status = status;
  }

  // Assign rider
  if (assigned_rider !== undefined) {
    updates.assigned_rider = assigned_rider;
  }

  // Build update query
  const keys = Object.keys(updates);

  if (keys.length === 0) {
    return res.status(400).json({
      error: "No valid fields to update",
    });
  }

  const setClause = keys
    .map((k) => `${k} = ?`)
    .join(", ");

  keys.forEach((k) =>
    params.push(updates[k])
  );

  params.push(id);

  db.prepare(
    `
    UPDATE deliveries
    SET ${setClause},
        updated_at = datetime('now')
    WHERE id = ?
  `
  ).run(...params);

  const updated = db
    .prepare(
      `SELECT * FROM deliveries WHERE id = ?`
    )
    .get(id);

  res.json({
    message: "Delivery updated successfully",
    delivery: updated,
  });
});

router.get("/", (req, res) => {
  console.log("VERIFY HIT:", req.query);

  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  console.log("EXPECTED:", process.env.META_VERIFY_TOKEN);
  console.log("RECEIVED:", token);

  if (mode === "subscribe" && token === process.env.META_VERIFY_TOKEN) {
    return res.status(200).send(challenge);
  }

  return res.sendStatus(403);
});

module.exports = router;