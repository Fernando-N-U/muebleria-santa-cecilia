PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS employees (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('admin', 'vendedor', 'logistica')),
  active        INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  sku         TEXT UNIQUE,
  name        TEXT NOT NULL,
  category    TEXT NOT NULL,
  description TEXT,
  price_cents INTEGER NOT NULL DEFAULT 0,
  material    TEXT,
  color       TEXT,
  width_cm    REAL,
  height_cm   REAL,
  depth_cm    REAL,
  stock       INTEGER NOT NULL DEFAULT 0,
  image_path  TEXT,
  active      INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS clients (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL UNIQUE,
  email      TEXT,
  address    TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS client_accounts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id     INTEGER NOT NULL UNIQUE REFERENCES clients(id),
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS quotes (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  code                TEXT UNIQUE,
  client_id           INTEGER NOT NULL REFERENCES clients(id),
  source_product_id   INTEGER REFERENCES products(id),
  title               TEXT NOT NULL,
  description         TEXT NOT NULL,
  width_cm            REAL,
  height_cm           REAL,
  depth_cm            REAL,
  material            TEXT,
  color               TEXT,
  quantity            INTEGER NOT NULL DEFAULT 1,
  reference_image     TEXT,
  status              TEXT NOT NULL DEFAULT 'pendiente'
                      CHECK (status IN ('pendiente', 'en_revision', 'cotizada', 'aceptada', 'rechazada')),
  quoted_price_cents  INTEGER,
  quote_message       TEXT,
  quoted_at           TEXT,
  employee_id         INTEGER REFERENCES employees(id),
  admin_notes         TEXT,
  created_at          TEXT NOT NULL,
  updated_at          TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  code             TEXT UNIQUE,
  quote_id         INTEGER REFERENCES quotes(id),
  client_id        INTEGER NOT NULL REFERENCES clients(id),
  title            TEXT NOT NULL,
  total_cents      INTEGER NOT NULL DEFAULT 0,
  status           TEXT NOT NULL DEFAULT 'confirmado'
                   CHECK (status IN ('confirmado', 'en_preparacion', 'despachado', 'en_ruta', 'entregado', 'cancelado')),
  delivery_address TEXT,
  promised_date    TEXT,
  notes            TEXT,
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id   INTEGER REFERENCES orders(id),
  quote_id   INTEGER REFERENCES quotes(id),
  kind       TEXT NOT NULL CHECK (kind IN ('cotizacion', 'estado')),
  phone      TEXT NOT NULL,
  message    TEXT NOT NULL,
  mode       TEXT NOT NULL CHECK (mode IN ('link', 'cloud')),
  status     TEXT NOT NULL CHECK (status IN ('pendiente', 'enviado', 'error')),
  error      TEXT,
  created_at TEXT NOT NULL,
  sent_at    TEXT
);

CREATE INDEX IF NOT EXISTS idx_client_accounts_client ON client_accounts(client_id);
CREATE INDEX IF NOT EXISTS idx_quotes_status ON quotes(status);
CREATE INDEX IF NOT EXISTS idx_quotes_client ON quotes(client_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_notifications_order ON notifications(order_id);
CREATE INDEX IF NOT EXISTS idx_notifications_quote ON notifications(quote_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(active);
