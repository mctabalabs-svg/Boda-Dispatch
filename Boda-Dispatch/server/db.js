const Database = require("better-sqlite3");
const path = require("path");

const db = new Database(
  path.join(__dirname, "boda_dispatch.db")
);

db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,

    wa_phone TEXT NOT NULL UNIQUE,

    profile_name TEXT,

    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY,

    customer_id TEXT NOT NULL,

    state TEXT DEFAULT 'awaiting_pickup',

    draft_data TEXT DEFAULT '{}',

    is_active INTEGER DEFAULT 1,

    last_message_at TEXT DEFAULT (datetime('now')),

    created_at TEXT DEFAULT (datetime('now')),

    updated_at TEXT DEFAULT (datetime('now')),

    FOREIGN KEY (customer_id)
      REFERENCES customers(id)
  );

  CREATE TABLE IF NOT EXISTS deliveries (
    id TEXT PRIMARY KEY,

    customer_id TEXT NOT NULL,

    reference_code TEXT UNIQUE NOT NULL,

    pickup_location TEXT NOT NULL,

    dropoff_location TEXT NOT NULL,

    recipient_name TEXT NOT NULL,

    recipient_phone TEXT NOT NULL,

    package_description TEXT NOT NULL,

    urgency TEXT NOT NULL,

    status TEXT DEFAULT 'pending',

    assigned_rider TEXT,

    created_at TEXT DEFAULT (datetime('now')),

    updated_at TEXT DEFAULT (datetime('now')),

    FOREIGN KEY (customer_id)
      REFERENCES customers(id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    customer_id TEXT NOT NULL,

    delivery_id TEXT,

    direction TEXT NOT NULL,

    message_type TEXT,

    body TEXT,

    raw_payload TEXT,

    created_at TEXT DEFAULT (datetime('now')),

    FOREIGN KEY (customer_id)
      REFERENCES customers(id),

    FOREIGN KEY (delivery_id)
      REFERENCES deliveries(id)
  );
`);

module.exports = db;