const { DatabaseSync } = require('node:sqlite');
const { nowIso, padCode } = require('../lib/utils');

function mapProduct(row) {
  if (!row) return null;
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    category: row.category,
    description: row.description,
    priceCents: row.price_cents,
    material: row.material,
    color: row.color,
    widthCm: row.width_cm,
    heightCm: row.height_cm,
    depthCm: row.depth_cm,
    stock: row.stock,
    imagePath: row.image_path,
    active: Boolean(row.active),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

const QUOTE_JOIN = `
  SELECT q.*, c.name AS client_name, c.phone AS client_phone, c.email AS client_email,
         p.name AS source_product_name, p.image_path AS source_product_image,
         e.name AS employee_name, o.code AS order_code, o.status AS order_status
  FROM quotes q
  JOIN clients c ON c.id = q.client_id
  LEFT JOIN products p ON p.id = q.source_product_id
  LEFT JOIN employees e ON e.id = q.employee_id
  LEFT JOIN orders o ON o.quote_id = q.id
`;

function mapQuote(row) {
  if (!row) return null;
  return {
    id: row.id,
    code: row.code,
    clientId: row.client_id,
    client: {
      id: row.client_id,
      name: row.client_name,
      phone: row.client_phone,
      email: row.client_email
    },
    sourceProductId: row.source_product_id,
    sourceProduct: row.source_product_id
      ? { id: row.source_product_id, name: row.source_product_name, imagePath: row.source_product_image }
      : null,
    title: row.title,
    description: row.description,
    widthCm: row.width_cm,
    heightCm: row.height_cm,
    depthCm: row.depth_cm,
    material: row.material,
    color: row.color,
    quantity: row.quantity,
    referenceImage: row.reference_image,
    status: row.status,
    quotedPriceCents: row.quoted_price_cents,
    quoteMessage: row.quote_message,
    quotedAt: row.quoted_at,
    employeeId: row.employee_id,
    employeeName: row.employee_name,
    orderCode: row.order_code || null,
    orderStatus: row.order_status || null,
    adminNotes: row.admin_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapOrder(row) {
  if (!row) return null;
  return {
    id: row.id,
    code: row.code,
    quoteId: row.quote_id,
    client: { id: row.client_id, name: row.client_name, phone: row.client_phone, email: row.client_email },
    title: row.title,
    totalCents: row.total_cents,
    status: row.status,
    deliveryAddress: row.delivery_address,
    promisedDate: row.promised_date,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

const ORDER_JOIN = `
  SELECT o.*, c.name AS client_name, c.phone AS client_phone, c.email AS client_email
  FROM orders o
  JOIN clients c ON c.id = o.client_id
`;

function mapEmployee(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    active: Boolean(row.active),
    createdAt: row.created_at
  };
}

function mapNotification(row) {
  if (!row) return null;
  return {
    id: row.id,
    orderId: row.order_id,
    quoteId: row.quote_id,
    orderCode: row.order_code,
    quoteCode: row.quote_code,
    kind: row.kind,
    phone: row.phone,
    message: row.message,
    mode: row.mode,
    status: row.status,
    error: row.error,
    createdAt: row.created_at,
    sentAt: row.sent_at
  };
}

class SqliteRepository {
  constructor(file) {
    this.db = new DatabaseSync(file);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
  }

  exec(sql) {
    this.db.exec(sql);
  }

  close() {
    this.db.close();
  }

  /* ---------- Empleados ---------- */
  async findEmployeeByEmail(email) {
    const row = this.db
      .prepare('SELECT * FROM employees WHERE email = ? AND active = 1')
      .get(String(email || '').toLowerCase());
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      passwordHash: row.password_hash
    };
  }

  async getEmployee(id) {
    const row = this.db.prepare('SELECT id, name, email, role FROM employees WHERE id = ? AND active = 1').get(id);
    return row ? { id: row.id, name: row.name, email: row.email, role: row.role } : null;
  }

  async createEmployee({ name, email, passwordHash, role }) {
    const ts = nowIso();
    const result = this.db
      .prepare('INSERT INTO employees (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(name, email.toLowerCase(), passwordHash, role, ts);
    return this.getEmployeeById(Number(result.lastInsertRowid));
  }

  async countEmployees() {
    return this.db.prepare('SELECT COUNT(*) AS total FROM employees').get().total;
  }

  async listEmployees() {
    const rows = this.db
      .prepare(
        `SELECT id, name, email, role, active, created_at FROM employees
         ORDER BY active DESC,
                  CASE role WHEN 'admin' THEN 0 WHEN 'vendedor' THEN 1 ELSE 2 END,
                  name COLLATE NOCASE`
      )
      .all();
    return rows.map(mapEmployee);
  }

  async getEmployeeById(id) {
    const row = this.db
      .prepare('SELECT id, name, email, role, active, created_at FROM employees WHERE id = ?')
      .get(id);
    return mapEmployee(row);
  }

  async updateEmployee(id, data) {
    const columns = { name: 'name', role: 'role', active: 'active', passwordHash: 'password_hash' };
    const fields = [];
    const params = [];
    for (const [key, column] of Object.entries(columns)) {
      if (data[key] !== undefined) {
        fields.push(`${column} = ?`);
        params.push(key === 'active' ? (data.active ? 1 : 0) : data[key]);
      }
    }
    if (!fields.length) return this.getEmployeeById(id);
    params.push(Number(id));
    this.db.prepare(`UPDATE employees SET ${fields.join(', ')} WHERE id = ?`).run(...params);
    return this.getEmployeeById(id);
  }

  /* ---------- Productos ---------- */
  async listProducts({ search = '', category = '', includeInactive = false } = {}) {
    const clauses = [];
    const params = [];
    if (!includeInactive) clauses.push('active = 1');
    if (category) {
      clauses.push('category = ?');
      params.push(category);
    }
    if (search) {
      clauses.push('(name LIKE ? OR description LIKE ? OR category LIKE ? OR material LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM products ${where} ORDER BY category ASC, name ASC`)
      .all(...params);
    return rows.map(mapProduct);
  }

  async getProduct(id, includeInactive = false) {
    const row = this.db
      .prepare(`SELECT * FROM products WHERE id = ? ${includeInactive ? '' : 'AND active = 1'}`)
      .get(Number(id));
    return mapProduct(row);
  }

  async createProduct(data) {
    const ts = nowIso();
    const result = this.db
      .prepare(
        `INSERT INTO products (sku, name, category, description, price_cents, material, color,
          width_cm, height_cm, depth_cm, stock, image_path, active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        data.sku || null,
        data.name,
        data.category,
        data.description || null,
        data.priceCents || 0,
        data.material || null,
        data.color || null,
        data.widthCm ?? null,
        data.heightCm ?? null,
        data.depthCm ?? null,
        data.stock || 0,
        data.imagePath || null,
        data.active === false ? 0 : 1,
        ts,
        ts
      );
    return this.getProduct(Number(result.lastInsertRowid), true);
  }

  async updateProduct(id, data) {
    const fields = [];
    const params = [];
    const columns = {
      sku: 'sku',
      name: 'name',
      category: 'category',
      description: 'description',
      priceCents: 'price_cents',
      material: 'material',
      color: 'color',
      widthCm: 'width_cm',
      heightCm: 'height_cm',
      depthCm: 'depth_cm',
      stock: 'stock',
      imagePath: 'image_path',
      active: 'active'
    };
    for (const [key, column] of Object.entries(columns)) {
      if (data[key] !== undefined) {
        fields.push(`${column} = ?`);
        params.push(key === 'active' ? (data.active ? 1 : 0) : data[key]);
      }
    }
    if (!fields.length) return this.getProduct(id, true);
    fields.push('updated_at = ?');
    params.push(nowIso(), Number(id));
    this.db.prepare(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`).run(...params);
    return this.getProduct(id, true);
  }

  async listCategories() {
    const rows = this.db
      .prepare('SELECT DISTINCT category FROM products WHERE active = 1 ORDER BY category ASC')
      .all();
    return rows.map((row) => row.category);
  }

  /* ---------- Clientes ---------- */
  async upsertClient({ name, phone, email }) {
    const existing = this.db.prepare('SELECT * FROM clients WHERE phone = ?').get(phone);
    if (existing) {
      this.db
        .prepare('UPDATE clients SET name = ?, email = COALESCE(?, email) WHERE id = ?')
        .run(name, email || null, existing.id);
      return { id: existing.id, name, phone, email: email || existing.email };
    }
    const result = this.db
      .prepare('INSERT INTO clients (name, phone, email, created_at) VALUES (?, ?, ?, ?)')
      .run(name, phone, email || null, nowIso());
    return { id: Number(result.lastInsertRowid), name, phone, email: email || null };
  }

  /* ---------- Cotizaciones ---------- */
  async createQuote(data) {
    const ts = nowIso();
    const result = this.db
      .prepare(
        `INSERT INTO quotes (client_id, source_product_id, title, description, width_cm, height_cm,
          depth_cm, material, color, quantity, reference_image, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pendiente', ?, ?)`
      )
      .run(
        data.clientId,
        data.sourceProductId || null,
        data.title,
        data.description,
        data.widthCm ?? null,
        data.heightCm ?? null,
        data.depthCm ?? null,
        data.material || null,
        data.color || null,
        data.quantity || 1,
        data.referenceImage || null,
        ts,
        ts
      );
    const id = Number(result.lastInsertRowid);
    const code = padCode('COT', id);
    this.db.prepare('UPDATE quotes SET code = ? WHERE id = ?').run(code, id);
    return this.getQuote(id);
  }

  async getQuote(id) {
    const row = this.db.prepare(`${QUOTE_JOIN} WHERE q.id = ?`).get(Number(id));
    return mapQuote(row);
  }

  async getQuoteByCode(code) {
    const row = this.db.prepare(`${QUOTE_JOIN} WHERE q.code = ?`).get(code);
    return mapQuote(row);
  }

  async listQuotes({ status = '' } = {}) {
    const params = [];
    let where = '';
    if (status) {
      where = 'WHERE q.status = ?';
      params.push(status);
    }
    const rows = this.db.prepare(`${QUOTE_JOIN} ${where} ORDER BY q.created_at DESC`).all(...params);
    return rows.map(mapQuote);
  }

  async updateQuote(id, data) {
    const columns = {
      status: 'status',
      quotedPriceCents: 'quoted_price_cents',
      quoteMessage: 'quote_message',
      quotedAt: 'quoted_at',
      employeeId: 'employee_id',
      adminNotes: 'admin_notes'
    };
    const fields = [];
    const params = [];
    for (const [key, column] of Object.entries(columns)) {
      if (data[key] !== undefined) {
        fields.push(`${column} = ?`);
        params.push(data[key]);
      }
    }
    if (!fields.length) return this.getQuote(id);
    fields.push('updated_at = ?');
    params.push(nowIso(), Number(id));
    this.db.prepare(`UPDATE quotes SET ${fields.join(', ')} WHERE id = ?`).run(...params);
    return this.getQuote(id);
  }

  /* ---------- Pedidos ---------- */
  async createOrder(data) {
    const ts = nowIso();
    const result = this.db
      .prepare(
        `INSERT INTO orders (quote_id, client_id, title, total_cents, status, delivery_address,
          promised_date, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        data.quoteId || null,
        data.clientId,
        data.title,
        data.totalCents || 0,
        data.status || 'confirmado',
        data.deliveryAddress || null,
        data.promisedDate || null,
        data.notes || null,
        ts,
        ts
      );
    const id = Number(result.lastInsertRowid);
    const code = padCode('PED', id);
    this.db.prepare('UPDATE orders SET code = ? WHERE id = ?').run(code, id);
    return this.getOrder(id);
  }

  async getOrder(id) {
    const row = this.db.prepare(`${ORDER_JOIN} WHERE o.id = ?`).get(Number(id));
    return mapOrder(row);
  }

  async getOrderByQuoteId(quoteId) {
    const row = this.db.prepare(`${ORDER_JOIN} WHERE o.quote_id = ?`).get(Number(quoteId));
    return mapOrder(row);
  }

  async listOrders({ status = '' } = {}) {
    const params = [];
    let where = '';
    if (status) {
      where = 'WHERE o.status = ?';
      params.push(status);
    }
    const rows = this.db.prepare(`${ORDER_JOIN} ${where} ORDER BY o.created_at DESC`).all(...params);
    return rows.map(mapOrder);
  }

  async updateOrder(id, data) {
    const columns = {
      status: 'status',
      totalCents: 'total_cents',
      deliveryAddress: 'delivery_address',
      promisedDate: 'promised_date',
      notes: 'notes',
      title: 'title'
    };
    const fields = [];
    const params = [];
    for (const [key, column] of Object.entries(columns)) {
      if (data[key] !== undefined) {
        fields.push(`${column} = ?`);
        params.push(data[key]);
      }
    }
    if (!fields.length) return this.getOrder(id);
    fields.push('updated_at = ?');
    params.push(nowIso(), Number(id));
    this.db.prepare(`UPDATE orders SET ${fields.join(', ')} WHERE id = ?`).run(...params);
    return this.getOrder(id);
  }

  /* ---------- Notificaciones ---------- */
  async createNotification(data) {
    const result = this.db
      .prepare(
        `INSERT INTO notifications (order_id, quote_id, kind, phone, message, mode, status, error, created_at, sent_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        data.orderId || null,
        data.quoteId || null,
        data.kind,
        data.phone,
        data.message,
        data.mode,
        data.status,
        data.error || null,
        nowIso(),
        data.status === 'enviado' ? nowIso() : null
      );
    return this.getNotification(Number(result.lastInsertRowid));
  }

  async getNotification(id) {
    const row = this.db
      .prepare(
        `SELECT n.*, o.code AS order_code, q.code AS quote_code
         FROM notifications n
         LEFT JOIN orders o ON o.id = n.order_id
         LEFT JOIN quotes q ON q.id = n.quote_id
         WHERE n.id = ?`
      )
      .get(Number(id));
    return mapNotification(row);
  }

  async listNotifications({ orderId, quoteId, limit = 50 } = {}) {
    const clauses = [];
    const params = [];
    if (orderId) {
      clauses.push('n.order_id = ?');
      params.push(Number(orderId));
    }
    if (quoteId) {
      clauses.push('n.quote_id = ?');
      params.push(Number(quoteId));
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(
        `SELECT n.*, o.code AS order_code, q.code AS quote_code
         FROM notifications n
         LEFT JOIN orders o ON o.id = n.order_id
         LEFT JOIN quotes q ON q.id = n.quote_id
         ${where}
         ORDER BY n.created_at DESC
         LIMIT ?`
      )
      .all(...params, Number(limit));
    return rows.map(mapNotification);
  }

  /* ---------- Resumen ---------- */
  async getStats() {
    const quotes = this.db
      .prepare('SELECT status, COUNT(*) AS total FROM quotes GROUP BY status')
      .all()
      .reduce((acc, row) => ({ ...acc, [row.status]: row.total }), {});
    const orders = this.db
      .prepare("SELECT COUNT(*) AS total FROM orders WHERE status NOT IN ('entregado', 'cancelado')")
      .get().total;
    const products = this.db.prepare('SELECT COUNT(*) AS total FROM products WHERE active = 1').get().total;
    return { quotes, activeOrders: orders, products };
  }
}

module.exports = { SqliteRepository };
