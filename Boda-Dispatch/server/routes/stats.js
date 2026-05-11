const express = require("express");

const db = require("../db");

const router = express.Router();

// -----------------------------------------------------
// GET /api/stats
// Must NEVER return undefined (zero-fill required)
// -----------------------------------------------------
router.get("/", (req, res) => {
  // Total deliveries
  const total = db
    .prepare(
      `SELECT COUNT(*) as count FROM deliveries`
    )
    .get().count;

  // Deliveries today
  const today = db
    .prepare(
      `
      SELECT COUNT(*) as count
      FROM deliveries
      WHERE DATE(created_at) = DATE('now')
    `
    )
    .get().count;

  // Delivered today
  const deliveredToday = db
    .prepare(
      `
      SELECT COUNT(*) as count
      FROM deliveries
      WHERE status = 'delivered'
      AND DATE(updated_at) = DATE('now')
    `
    )
    .get().count;

  // Pending (most important for operator)
  const pending = db
    .prepare(
      `
      SELECT COUNT(*) as count
      FROM deliveries
      WHERE status = 'pending'
    `
    )
    .get().count;

  // Status breakdown (ZERO-FILL GUARANTEE)
  const rows = db
    .prepare(
      `
      SELECT status, COUNT(*) as count
      FROM deliveries
      GROUP BY status
    `
    )
    .all();

  const byStatus = {
    pending: 0,
    assigned: 0,
    picked_up: 0,
    delivered: 0,
    cancelled: 0,
  };

  rows.forEach((r) => {
    byStatus[r.status] = r.count;
  });

  res.json({
    total,
    today,
    deliveredToday,
    pending,
    byStatus,
  });
});

module.exports = router;