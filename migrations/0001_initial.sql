PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS gifts (
  id TEXT PRIMARY KEY, owner_token_hash TEXT NOT NULL, payload_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','deleted','archived')),
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_gifts_created_at ON gifts(created_at);
CREATE TABLE IF NOT EXISTS gift_media (
  id TEXT PRIMARY KEY, gift_id TEXT NOT NULL REFERENCES gifts(id) ON DELETE CASCADE,
  object_key TEXT NOT NULL UNIQUE, mime_type TEXT NOT NULL, byte_size INTEGER NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_gift_media_gift ON gift_media(gift_id, sort_order);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY, gift_id TEXT NOT NULL REFERENCES gifts(id), customer_contact TEXT,
  status TEXT NOT NULL DEFAULT 'new', quoted_amount INTEGER, currency TEXT NOT NULL DEFAULT 'EGP',
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), provider TEXT NOT NULL,
  provider_reference TEXT, amount INTEGER NOT NULL, currency TEXT NOT NULL DEFAULT 'EGP',
  status TEXT NOT NULL DEFAULT 'pending', verified_at TEXT, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS rate_limits (id TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires_at INTEGER NOT NULL);
