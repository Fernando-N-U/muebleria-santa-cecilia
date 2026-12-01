import { api } from '../api.js';
import {
  esc,
  money,
  dateTime,
  dateOnly,
  dims,
  statusBadge,
  statusLabel,
  quantityLabel,
  initials,
  roleLabel,
  phoneDisplay,
  waChatLink,
  debounce,
  todayISO,
  ORDER_STATUS,
  ORDER_FLOW
} from '../utils.js';
import {
  brand,
  icon,
  imgTag,
  loadingBlock,
  errorBlock,
  toast,
  openModal,
  confirmDialog,
  showWhatsAppResult,
  imageModal,
  statCard,
  emptyState
} from '../components.js';

let cachedSession;

export async function getSession(force = false) {
  if (!force && cachedSession !== undefined) return cachedSession;
  try {
    cachedSession = (await api.get('/api/auth/me')).employee;
  } catch {
    cachedSession = null;
  }
  return cachedSession;
}

document.addEventListener('click', async (event) => {
  const logout = event.target.closest('[data-logout]');
  if (!logout) return;
  event.preventDefault();
  try {
    await api.post('/api/auth/logout');
  } catch {
    /* la sesión pudo haber expirado */
  }
  cachedSession = null;
  location.hash = '#/';
});

function defaultStats() {
  return { quotes: {}, activeOrders: 0, products: 0, whatsappMode: 'link' };
}

function navItems(role) {
  const items = [
    { key: 'quotes', label: 'Cotizaciones', href: '#/empleado/cotizaciones', icon: 'inbox', roles: ['admin', 'vendedor'] },
    { key: 'products', label: 'Productos', href: '#/empleado/productos', icon: 'package', roles: ['admin', 'vendedor'] },
    { key: 'orders', label: 'Pedidos', href: '#/empleado/pedidos', icon: 'truck', roles: ['admin', 'vendedor', 'logistica'] },
    { key: 'clients', label: 'Clientes', href: '#/empleado/clientes', icon: 'user', roles: ['admin', 'vendedor', 'logistica'] },
    { key: 'users', label: 'Usuarios', href: '#/empleado/usuarios', icon: 'users', roles: ['admin'] }
  ];
  return items.filter((item) => item.roles.includes(role));
}

function clientBadges(client) {
  if (!client) return '';
  if (client.isVip) return '<span class="badge badge-vip">Recurrente</span>';
  if (client.hasAccount) return '<span class="badge badge-account">Con cuenta</span>';
  return '<span class="badge badge-sin-cuenta">Sin cuenta</span>';
}

function shellHtml(employee, stats, { active, title, subtitle, actions = '', content }) {
  const pendingQuotes = stats?.quotes?.pendiente || 0;
  const nav = navItems(employee.role)
    .map((item) => {
      const count =
        item.key === 'quotes' ? pendingQuotes : item.key === 'orders' ? stats?.activeOrders || 0 : 0;
      return `<a class="side-link${active === item.key ? ' is-active' : ''}" href="${item.href}">
        ${icon(item.icon)}<span>${item.label}</span>
        ${count ? `<span class="count">${count}</span>` : ''}
      </a>`;
    })
    .join('');

  const mode = stats?.whatsappMode || 'link';
  return `<div class="admin-shell">
    <aside class="sidebar">
      ${brand({ href: '#/empleado/cotizaciones' })}
      <nav class="side-nav" aria-label="Panel">
        <span class="side-label">Operación</span>
        ${nav}
      </nav>
      <div class="sidebar-foot">
        <div class="wa-status">
          <span class="wa-dot${mode === 'cloud' ? ' is-cloud' : ''}"></span>
          <span>WhatsApp · ${mode === 'cloud' ? 'envío automático' : 'enlace manual'}</span>
        </div>
        <div class="side-user">
          <span class="avatar">${esc(initials(employee.name))}</span>
          <div><strong>${esc(employee.name)}</strong><span>${esc(roleLabel(employee.role))}</span></div>
          <button type="button" class="icon-btn" title="Cerrar sesión" aria-label="Cerrar sesión" data-logout>${icon('logout')}</button>
        </div>
      </div>
    </aside>
    <div class="admin-main">
      <header class="admin-topbar">
        <div>
          <h1>${esc(title)}</h1>
          <p class="sub">${esc(subtitle)}</p>
        </div>
        <div class="topbar-actions">
          ${actions}
          <a class="btn btn-outline btn-sm" href="#/" target="_blank" rel="noopener">${icon('external')} Ver tienda</a>
        </div>
      </header>
      <main class="admin-content">${content}</main>
    </div>
  </div>`;
}

function loadingShell(employee, stats, { active, title, subtitle, actions = '' }) {
  return shellHtml(employee, stats, {
    active,
    title,
    subtitle,
    actions,
    content: loadingBlock('Cargando información…')
  });
}

function showViewError(app, employee, stats, meta, error) {
  if (error.status === 401) {
    cachedSession = null;
    location.hash = '#/empleado/login';
    return;
  }
  app.innerHTML = shellHtml(employee, stats, {
    ...meta,
    content: `<div class="stack">${errorBlock(error.message)}<div><button type="button" class="btn btn-outline btn-sm" id="view-retry">Reintentar</button></div></div>`
  });
  document.getElementById('view-retry')?.addEventListener('click', () => location.reload());
}

/* ==========================================================================
   Login
   ========================================================================== */

export async function renderLogin(app) {
  document.title = 'Acceso de personal · Muebles Santa Cecilia';
  const existing = await getSession();
  if (existing) {
    location.replace(existing.role === 'logistica' ? '#/empleado/pedidos' : '#/empleado/cotizaciones');
    return;
  }

  app.innerHTML = `<div class="login-page">
    <aside class="login-visual">
      <div>${brand({ href: '#/' })}</div>
      <div>
        <span class="eyebrow" style="color: #c9a05f">Panel interno</span>
        <h2>La tienda, ordenada en un solo lugar.</h2>
        <p>Solicitudes de cotización, catálogo y seguimiento de entregas del equipo de Muebles Santa Cecilia.</p>
      </div>
      <div class="login-foot"><span>Ica, Perú</span><span>·</span><span>Uso exclusivo del personal</span></div>
    </aside>
    <main class="login-main">
      <div class="login-card">
        <div>${brand()}</div>
        <div>
          <h1>Bienvenido de nuevo</h1>
          <p class="lead">Ingresa con tu cuenta de personal para gestionar cotizaciones, productos y pedidos.</p>
        </div>
        <form id="login-form" class="form-card" style="padding: 0; border: 0; background: transparent; gap: 18px">
          <div class="field">
            <label for="login-email">Correo</label>
            <input class="input" type="email" id="login-email" name="email" autocomplete="username" placeholder="nombre@santacecilia.pe" required>
          </div>
          <div class="field">
            <label for="login-password">Contraseña</label>
            <input class="input" type="password" id="login-password" name="password" autocomplete="current-password" required>
          </div>
          <div class="form-error" id="login-error" role="alert"></div>
          <button class="btn btn-primary btn-block" type="submit" id="login-submit">Ingresar al panel</button>
        </form>
        <div class="demo-box">
          <strong>Cuentas de demostración</strong>
          <ul>
            <li><span>Administración</span><code>admin@santacecilia.pe / admin123</code></li>
            <li><span>Ventas</span><code>vendedor@santacecilia.pe / vendedor123</code></li>
            <li><span>Logística</span><code>entregas@santacecilia.pe / entregas123</code></li>
          </ul>
        </div>
        <p class="login-back"><a href="#/">Volver a la tienda</a></p>
      </div>
    </main>
  </div>`;

  const form = document.getElementById('login-form');
  const errorBox = document.getElementById('login-error');
  const button = document.getElementById('login-submit');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorBox.classList.remove('is-visible');
    button.disabled = true;
    button.textContent = 'Ingresando…';
    try {
      const data = await api.post('/api/auth/login', {
        email: form.email.value.trim(),
        password: form.password.value
      });
      cachedSession = data.employee;
      const stored = sessionStorage.getItem('msc_redirect');
      sessionStorage.removeItem('msc_redirect');
      const fallback = data.employee.role === 'logistica' ? '#/empleado/pedidos' : '#/empleado/cotizaciones';
      const storedIsAllowed =
        stored && !(data.employee.role === 'logistica' && /cotizaciones|productos/.test(stored));
      location.hash = storedIsAllowed ? stored : fallback;
    } catch (error) {
      errorBox.textContent = error.message;
      errorBox.classList.add('is-visible');
      button.disabled = false;
      button.textContent = 'Ingresar al panel';
    }
  });
}

/* ==========================================================================
   Cotizaciones
   ========================================================================== */

export async function renderQuotes(app) {
  const employee = await getSession();
  if (!employee) return;
  document.title = 'Cotizaciones · Panel interno';

  const meta = {
    active: 'quotes',
    title: 'Cotizaciones',
    subtitle: 'Solicitudes recibidas desde la tienda en línea',
    actions: `<a class="btn btn-outline btn-sm" href="#/empleado/productos">Gestionar catálogo</a>`
  };

  app.innerHTML = loadingShell(employee, defaultStats(), meta);

  let quotes;
  let stats;
  try {
    const [data, statsResult] = await Promise.all([api.get('/api/admin/quotes'), api.get('/api/admin/stats')]);
    quotes = data.quotes;
    stats = statsResult;
  } catch (error) {
    showViewError(app, employee, defaultStats(), meta, error);
    return;
  }

  const hasOrder = (quote) => Boolean(quote.orderCode);
  let filter = 'gestion';
  const tabs = [
    { key: 'gestion', label: 'En gestión', count: quotes.filter((quote) => !hasOrder(quote) && quote.status !== 'rechazada').length },
    { key: 'pedido', label: 'Con pedido', count: quotes.filter(hasOrder).length },
    { key: 'rechazada', label: 'Rechazadas', count: quotes.filter((quote) => !hasOrder(quote) && quote.status === 'rechazada').length },
    { key: 'todas', label: 'Todas', count: quotes.length }
  ];

  const content = `<div class="stat-grid">
      ${statCard('Pendientes', stats.quotes?.pendiente || 0, 'Esperan atención')}
      ${statCard('Cotizadas', stats.quotes?.cotizada || 0, 'Precio enviado')}
      ${statCard('Aceptadas', stats.quotes?.aceptada || 0, 'Listas para pedido')}
      ${statCard('Pedidos activos', stats.activeOrders, 'En proceso de entrega')}
    </div>
    <div class="toolbar">
      <div class="tabs" id="quote-tabs" role="tablist">
        ${tabs
          .map(
            (tab) =>
              `<button type="button" class="tab${tab.key === filter ? ' is-active' : ''}" data-filter="${tab.key}">${tab.label}<span class="count">${tab.count}</span></button>`
          )
          .join('')}
      </div>
    </div>
    <div class="panel">
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Código</th>
              <th>Cliente</th>
              <th>Mueble solicitado</th>
              <th>Recibida</th>
              <th>Estado</th>
              <th class="num">Precio</th>
              <th></th>
            </tr>
          </thead>
          <tbody id="quotes-body"></tbody>
        </table>
      </div>
    </div>`;

  app.innerHTML = shellHtml(employee, stats, { ...meta, content });

  const tbody = document.getElementById('quotes-body');

  function renderRows() {
    let visible;
    if (filter === 'todas') visible = quotes;
    else if (filter === 'gestion') visible = quotes.filter((quote) => !hasOrder(quote) && quote.status !== 'rechazada');
    else if (filter === 'pedido') visible = quotes.filter(hasOrder);
    else visible = quotes.filter((quote) => !hasOrder(quote) && quote.status === 'rechazada');
    if (!visible.length) {
      const emptyCopy = {
        gestion: 'Las solicitudes pendientes, en revisión o cotizadas aparecen aquí hasta que generes su pedido.',
        pedido: 'Cuando conviertas una cotización en pedido, se moverá a esta zona.',
        rechazada: 'Las solicitudes rechazadas se guardan en esta zona.',
        todas: 'Cuando un cliente envíe una solicitud desde la tienda aparecerá aquí.'
      };
      tbody.innerHTML = `<tr><td colspan="7">${emptyState('Sin cotizaciones en esta zona', emptyCopy[filter])}</td></tr>`;
      return;
    }
    tbody.innerHTML = visible
      .map(
        (quote) => `<tr class="row-link" data-id="${quote.id}">
          <td><span class="code">${esc(quote.code)}</span></td>
          <td>
            <div class="cell-stack">
              <span class="cell-strong">${esc(quote.client.name)}${
                quote.client.isVip
                  ? '<span class="badge badge-vip" style="margin-left: 8px">Recurrente</span>'
                  : quote.client.hasAccount
                    ? '<span class="badge badge-account" style="margin-left: 8px">Con cuenta</span>'
                    : ''
              }</span>
              <span>${esc(phoneDisplay(quote.client.phone))}</span>
            </div>
          </td>
          <td>
            <div class="cell-stack">
              <span>${esc(quote.title)}</span>
              <span>${quote.sourceProduct ? `Base: ${esc(quote.sourceProduct.name)}` : 'Mueble a medida'}</span>
            </div>
          </td>
          <td class="num">${esc(dateTime(quote.createdAt))}</td>
          <td>${statusBadge(quote.status)}${
            quote.orderCode ? `<span class="hint" style="display: block; margin-top: 4px">Pedido ${esc(quote.orderCode)}</span>` : ''
          }</td>
          <td class="num">${quote.quotedPriceCents ? money(quote.quotedPriceCents) : '—'}</td>
          <td class="actions"><a class="btn btn-outline btn-sm" href="#/empleado/cotizaciones/${quote.id}">Revisar</a></td>
        </tr>`
      )
      .join('');
  }

  document.querySelectorAll('[data-filter]').forEach((tab) => {
    tab.addEventListener('click', () => {
      filter = tab.dataset.filter;
      document.querySelectorAll('[data-filter]').forEach((other) => {
        other.classList.toggle('is-active', other === tab);
      });
      renderRows();
    });
  });

  tbody.addEventListener('click', (event) => {
    if (event.target.closest('a')) return;
    const row = event.target.closest('tr[data-id]');
    if (row) location.hash = `#/empleado/cotizaciones/${row.dataset.id}`;
  });

  renderRows();
}

export async function renderQuoteDetail(app, quoteId) {
  const employee = await getSession();
  if (!employee) return;
  document.title = 'Detalle de cotización · Panel interno';

  const meta = {
    active: 'quotes',
    title: 'Detalle de cotización',
    subtitle: 'Revisa la solicitud, envía el precio y gestiona el pedido',
    actions: '<a class="btn btn-outline btn-sm" href="#/empleado/cotizaciones">Volver a la lista</a>'
  };

  app.innerHTML = loadingShell(employee, defaultStats(), meta);

  let data;
  let stats;
  try {
    [data, stats] = await Promise.all([api.get(`/api/admin/quotes/${quoteId}`), api.get('/api/admin/stats')]);
  } catch (error) {
    showViewError(app, employee, defaultStats(), meta, error);
    return;
  }

  const { quote, notifications, order } = data;
  const reload = () => renderQuoteDetail(app, quoteId);
  const closed = ['aceptada', 'rechazada'].includes(quote.status);

  const notificationsHtml = notifications.length
    ? `<ul class="timeline">${notifications
        .map(
          (notification) => `<li>
            <time>${esc(dateTime(notification.createdAt))}</time>
            <strong>${notification.kind === 'cotizacion' ? 'Cotización enviada' : 'Aviso de estado'} · ${
              notification.status === 'enviado'
                ? 'Enviado'
                : notification.status === 'error'
                  ? 'Con error'
                  : 'Pendiente de envío'
            }</strong>
            <p>${esc(notification.message.split('\n').slice(0, 3).join(' '))}…</p>
            <details class="message-preview">
              <summary>Ver mensaje completo</summary>
              <pre>${esc(notification.message)}</pre>
            </details>
            ${
              notification.whatsappUrl
                ? `<a class="wa-link" href="${esc(notification.whatsappUrl)}" target="_blank" rel="noopener">${icon('message')} Abrir WhatsApp</a>`
                : ''
            }
          </li>`
        )
        .join('')}</ul>`
    : '<p class="card-sub">Todavía no se registraron mensajes para esta solicitud.</p>';

  let quoteActionCard = '';
  if (!closed) {
    quoteActionCard = `<div class="card">
      <div class="card-head"><h3>Cotización</h3></div>
      <form id="quote-price-form" class="form-grid">
        <div class="field">
          <label for="quote-price">Precio total propuesto (S/)</label>
          <div class="price-input">
            <span class="prefix">S/</span>
            <input class="input" id="quote-price" name="price" type="number" min="1" step="0.01" required
              value="${quote.quotedPriceCents ? (quote.quotedPriceCents / 100).toFixed(2) : ''}" placeholder="0.00">
          </div>
          <span class="hint">Precio final que incluye la personalización solicitada.</span>
        </div>
        <div class="field">
          <label for="quote-message">Mensaje adicional (opcional)</label>
          <textarea class="textarea" id="quote-message" name="message" maxlength="600" style="min-height: 84px"
            placeholder="Ej. Incluye transporte dentro de Ica y armado en el domicilio.">${esc(quote.quoteMessage || '')}</textarea>
        </div>
        <div class="form-error" id="quote-form-error" role="alert"></div>
        <button type="submit" class="btn btn-primary btn-block" id="quote-send">
          ${icon('message')} ${quote.quotedPriceCents ? 'Reenviar cotización por WhatsApp' : 'Enviar cotización por WhatsApp'}
        </button>
        <p class="hint">El mensaje se genera con los datos del mueble y se envía al WhatsApp del cliente.</p>
      </form>
    </div>`;
  } else {
    quoteActionCard = `<div class="card">
      <div class="card-head"><h3>Cotización</h3>${statusBadge(quote.status)}</div>
      <div class="info-list">
        <div class="info-row"><span>Precio enviado</span><strong>${quote.quotedPriceCents ? money(quote.quotedPriceCents) : '—'}</strong></div>
        <div class="info-row"><span>Enviada</span><strong>${quote.quotedAt ? esc(dateTime(quote.quotedAt)) : '—'}</strong></div>
        <div class="info-row"><span>Atendida por</span><strong>${esc(quote.employeeName || '—')}</strong></div>
      </div>
      ${quote.quoteMessage ? `<div class="description-block">${esc(quote.quoteMessage)}</div>` : ''}
      ${
        quote.status === 'aceptada'
          ? '<p class="hint" style="margin-top: 12px">El cliente confirmó la compra. Genera el pedido para iniciar el seguimiento de entrega.</p>'
          : quote.status === 'rechazada'
            ? '<p class="hint" style="margin-top: 12px">Esta cotización fue rechazada. Puedes reabrirla desde la gestión de estado.</p>'
            : ''
      }
    </div>`;
  }

  const statusButtons = [];
  if (quote.status === 'pendiente') {
    statusButtons.push('<button type="button" class="btn btn-outline btn-sm" data-status="en_revision">Marcar en revisión</button>');
  }
  if (['pendiente', 'en_revision'].includes(quote.status)) {
    statusButtons.push('<button type="button" class="btn btn-danger btn-sm" data-status="rechazada">Rechazar</button>');
  }
  if (quote.status === 'cotizada') {
    statusButtons.push('<button type="button" class="btn btn-success btn-sm" data-status="aceptada">Cliente aceptó</button>');
    statusButtons.push('<button type="button" class="btn btn-danger btn-sm" data-status="rechazada">Rechazar</button>');
  }
  if (quote.status === 'rechazada' && !order) {
    statusButtons.push('<button type="button" class="btn btn-outline btn-sm" data-status="pendiente">Reabrir solicitud</button>');
  }

  let orderCard = '';
  if (order) {
    orderCard = `<div class="card">
      <div class="card-head"><h3>Pedido generado</h3>${statusBadge(order.status, 'order')}</div>
      <div class="info-list">
        <div class="info-row"><span>Pedido</span><strong>${esc(order.code)}</strong></div>
        <div class="info-row"><span>Total</span><strong>${money(order.totalCents)}</strong></div>
        <div class="info-row"><span>Entrega estimada</span><strong>${esc(dateOnly(order.promisedDate))}</strong></div>
      </div>
      <a class="btn btn-outline btn-block btn-sm" style="margin-top: 16px" href="#/empleado/pedidos/${order.id}">Ver seguimiento del pedido</a>
    </div>`;
  } else if (quote.quotedPriceCents && quote.status !== 'rechazada') {
    const defaultDate = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    orderCard = `<div class="card">
      <div class="card-head"><h3>Crear pedido</h3></div>
      <p class="card-sub" style="margin-bottom: 14px">Al crearlo se envía al cliente el aviso de confirmación por WhatsApp.</p>
      <form id="order-create-form" class="form-grid">
        <div class="field">
          <label for="order-address">Dirección de entrega</label>
          <input class="input" id="order-address" name="deliveryAddress" maxlength="250"
            value="${esc(quote.client.address || '')}"
            placeholder="Calle, número, distrito">${
              quote.client.address
                ? '<span class="hint">Tomada de la cuenta del cliente; puedes ajustarla antes de crear el pedido.</span>'
                : ''
            }
        </div>
        <div class="field">
          <label for="order-date">Fecha estimada de entrega</label>
          <input class="input" id="order-date" name="promisedDate" type="date" value="${defaultDate}" min="${todayISO()}">
        </div>
        <div class="field">
          <label for="order-notes">Notas internas</label>
          <textarea class="textarea" id="order-notes" name="notes" maxlength="1000" style="min-height: 70px" placeholder="Detalles de fabricación, coordinación con proveedor…"></textarea>
        </div>
        <div class="form-error" id="order-form-error" role="alert"></div>
        <button type="submit" class="btn btn-ink btn-block" id="order-create">
          ${icon('package')} Crear pedido y avisar por WhatsApp
        </button>
      </form>
    </div>`;
  } else {
    orderCard = `<div class="card">
      <div class="card-head"><h3>Pedido</h3></div>
      <p class="card-sub">Envía primero la cotización con su precio para poder generar el pedido.</p>
    </div>`;
  }

  const content = `<a class="back-link" href="#/empleado/cotizaciones">${icon('arrowLeft')} Volver a cotizaciones</a>
    <div class="page-head">
      <div>
        <h2>${esc(quote.code)} · ${esc(quote.title)}</h2>
        <p class="sub">Recibida el ${esc(dateTime(quote.createdAt))} · ${quote.sourceProduct ? `Basada en ${esc(quote.sourceProduct.name)}` : 'Mueble a medida'}</p>
      </div>
      <div class="spacer"></div>
      ${statusBadge(quote.status)}
    </div>
    <div class="detail-grid">
      <div>
        <div class="card">
          <div class="card-head"><h3>Solicitud del cliente</h3></div>
          <div class="info-list">
            <div class="info-row"><span>Medidas</span><strong>${esc(dims(quote))}</strong></div>
            <div class="info-row"><span>Material</span><strong>${esc(quote.material || 'A elección')}</strong></div>
            <div class="info-row"><span>Acabado</span><strong>${esc(quote.color || 'A elección')}</strong></div>
            <div class="info-row"><span>Cantidad</span><strong>${esc(quantityLabel(quote.quantity))}</strong></div>
            <div class="info-row"><span>Producto base</span><strong>${quote.sourceProduct ? esc(quote.sourceProduct.name) : 'Sin producto base'}</strong></div>
          </div>
          <div class="description-block">${esc(quote.description)}</div>
          ${
            quote.referenceImage
              ? `<div class="reference-thumb" data-image="${esc(quote.referenceImage)}">
                  ${imgTag(quote.referenceImage, 'Referencia enviada por el cliente')}
                  <div><strong>Imagen de referencia</strong><span>Haz clic para ampliar</span></div>
                </div>`
              : ''
          }
        </div>

        <div class="card">
          <div class="card-head"><h3>Cliente</h3>${clientBadges(quote.client)}</div>
          <div class="client-card">
            <span class="avatar">${esc(initials(quote.client.name))}</span>
            <div>
              <strong>${esc(quote.client.name)}</strong>
              <span>${esc(phoneDisplay(quote.client.phone))}${quote.client.email ? ` · ${esc(quote.client.email)}` : ''}</span>
            </div>
          </div>
          ${
            quote.client.address
              ? `<div class="client-address">${icon('mapPin')}<span>${esc(quote.client.address)}</span></div>`
              : ''
          }
          <div class="client-actions">
            <a class="btn btn-success btn-sm" href="${waChatLink(quote.client.phone)}" target="_blank" rel="noopener">${icon('message')} Escribir por WhatsApp</a>
            <a class="btn btn-outline btn-sm" href="tel:+${esc(quote.client.phone)}">${icon('phone')} Llamar</a>
            <a class="btn btn-outline btn-sm" href="#/empleado/clientes/${quote.client.id}">${icon('user')} Ver ficha</a>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>Mensajes enviados</h3><span class="card-sub">${notifications.length} registro(s)</span></div>
          ${notificationsHtml}
        </div>
      </div>

      <div>
        ${quoteActionCard}

        <div class="card">
          <div class="card-head"><h3>Gestión</h3></div>
          ${statusButtons.length ? `<div class="status-actions" id="status-actions">${statusButtons.join('')}</div>` : '<p class="card-sub" style="margin-bottom: 12px">Sin acciones de estado disponibles.</p>'}
          <form id="notes-form" class="form-grid" style="margin-top: 16px">
            <div class="field">
              <label for="admin-notes">Notas internas</label>
              <textarea class="textarea" id="admin-notes" name="adminNotes" maxlength="1000" style="min-height: 70px"
                placeholder="Disponibilidad de materiales, coordinación con proveedor…">${esc(quote.adminNotes || '')}</textarea>
            </div>
            <button type="submit" class="btn btn-outline btn-sm" id="notes-save">Guardar notas</button>
          </form>
        </div>

        ${orderCard}
      </div>
    </div>`;

  app.innerHTML = shellHtml(employee, stats, { ...meta, content });

  document.querySelector('[data-image]')?.addEventListener('click', (event) => {
    imageModal(event.currentTarget.dataset.image);
  });

  document.querySelectorAll('#status-actions [data-status]').forEach((button) => {
    button.addEventListener('click', async () => {
      const status = button.dataset.status;
      const labels = { en_revision: 'en revisión', aceptada: 'aceptada', rechazada: 'rechazada', pendiente: 'pendiente' };
      if (status === 'rechazada') {
        const confirmed = await confirmDialog({
          title: 'Rechazar cotización',
          message: 'La solicitud quedará marcada como rechazada. Podrás reabrirla luego si es necesario.',
          confirmLabel: 'Rechazar',
          danger: true
        });
        if (!confirmed) return;
      } else {
        const confirmed = await confirmDialog({
          title: 'Actualizar estado',
          message: `¿Marcar la cotización como ${labels[status]}?`,
          confirmLabel: 'Confirmar'
        });
        if (!confirmed) return;
      }
      button.disabled = true;
      try {
        await api.patch(`/api/admin/quotes/${quote.id}`, { status });
        toast('Estado actualizado.');
        await reload();
      } catch (error) {
        toast(error.message, 'error');
        button.disabled = false;
      }
    });
  });

  const priceForm = document.getElementById('quote-price-form');
  if (priceForm) {
    priceForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const errorBox = document.getElementById('quote-form-error');
      const button = document.getElementById('quote-send');
      errorBox.classList.remove('is-visible');
      const price = priceForm.price.value;
      if (!price || Number(price) <= 0) {
        errorBox.textContent = 'Ingresa el precio total de la cotización.';
        errorBox.classList.add('is-visible');
        return;
      }
      button.disabled = true;
      button.textContent = 'Enviando…';
      try {
        const result = await api.post(`/api/admin/quotes/${quote.id}/quote`, {
          price,
          message: priceForm.message.value.trim()
        });
        toast(
          result.whatsapp?.status === 'enviado'
            ? 'Cotización enviada por WhatsApp.'
            : 'Cotización registrada. Envía el mensaje por WhatsApp.'
        );
        showWhatsAppResult({
          title: 'Cotización lista para enviar',
          message: result.notification.message,
          whatsapp: result.whatsapp
        });
        await reload();
      } catch (error) {
        errorBox.textContent = error.message;
        errorBox.classList.add('is-visible');
        button.disabled = false;
        button.textContent = 'Enviar cotización por WhatsApp';
      }
    });
  }

  const notesForm = document.getElementById('notes-form');
  notesForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = document.getElementById('notes-save');
    button.disabled = true;
    try {
      await api.patch(`/api/admin/quotes/${quote.id}`, { adminNotes: notesForm.adminNotes.value.trim() });
      toast('Notas guardadas.');
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      button.disabled = false;
    }
  });

  const orderForm = document.getElementById('order-create-form');
  if (orderForm) {
    orderForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const errorBox = document.getElementById('order-form-error');
      const button = document.getElementById('order-create');
      errorBox.classList.remove('is-visible');
      button.disabled = true;
      button.textContent = 'Creando pedido…';
      try {
        const result = await api.post(`/api/admin/quotes/${quote.id}/order`, {
          deliveryAddress: orderForm.deliveryAddress.value.trim(),
          promisedDate: orderForm.promisedDate.value || null,
          notes: orderForm.notes.value.trim()
        });
        toast(`Pedido ${result.order.code} creado.`);
        showWhatsAppResult({
          title: 'Pedido confirmado · aviso al cliente',
          message: result.notification.message,
          whatsapp: result.whatsapp
        });
        await reload();
      } catch (error) {
        errorBox.textContent = error.message;
        errorBox.classList.add('is-visible');
        button.disabled = false;
        button.innerHTML = `${icon('package')} Crear pedido y avisar por WhatsApp`;
      }
    });
  }
}

/* ==========================================================================
   Productos
   ========================================================================== */

function categoriesOf(products) {
  return [...new Set(products.map((product) => product.category))].sort();
}

function openProductForm(product, categories, onSaved) {
  const isEdit = Boolean(product);
  const categoryOptions = [...new Set(['Salas', 'Comedores', 'Dormitorios', 'Oficina', 'Almacenamiento', ...categories])];
  const body = `<form id="product-form" class="form-grid">
    <div class="field-row">
      <div class="field">
        <label for="p-name">Nombre <span class="req">*</span></label>
        <input class="input" id="p-name" name="name" maxlength="120" required value="${esc(product?.name || '')}" placeholder="Ej. Sofá Lima 3 cuerpos">
      </div>
      <div class="field">
        <label for="p-sku">SKU</label>
        <input class="input" id="p-sku" name="sku" maxlength="40" value="${esc(product?.sku || '')}" placeholder="MSC-SAL-004">
      </div>
    </div>
    <div class="field-row">
      <div class="field">
        <label for="p-category">Categoría <span class="req">*</span></label>
        <input class="input" id="p-category" name="category" list="categories-list" maxlength="60" required value="${esc(product?.category || '')}" placeholder="Salas">
        <datalist id="categories-list">${categoryOptions.map((category) => `<option value="${esc(category)}"></option>`).join('')}</datalist>
      </div>
      <div class="field">
        <label for="p-price">Precio base (S/) <span class="req">*</span></label>
        <input class="input" id="p-price" name="price" type="number" min="0.01" step="0.01" required value="${product ? (product.priceCents / 100).toFixed(2) : ''}" placeholder="1890.00">
      </div>
      <div class="field">
        <label for="p-stock">Stock</label>
        <input class="input" id="p-stock" name="stock" type="number" min="0" step="1" value="${product?.stock ?? 0}">
      </div>
    </div>
    <div class="field-row">
      <div class="field">
        <label for="p-material">Material</label>
        <input class="input" id="p-material" name="material" maxlength="100" value="${esc(product?.material || '')}" placeholder="Madera tornillo y tela lino">
      </div>
      <div class="field">
        <label for="p-color">Color / acabado</label>
        <input class="input" id="p-color" name="color" maxlength="100" value="${esc(product?.color || '')}" placeholder="Arena">
      </div>
      <div class="field">
        <label for="p-active">Estado</label>
        <select class="select" id="p-active" name="active">
          <option value="true"${product?.active === false ? '' : ' selected'}>Activo en catálogo</option>
          <option value="false"${product?.active === false ? ' selected' : ''}>Inactivo</option>
        </select>
      </div>
    </div>
    <div class="field-row cols-3">
      <div class="field">
        <label for="p-width">Ancho (cm)</label>
        <input class="input" id="p-width" name="widthCm" type="number" min="10" max="1000" step="1" value="${product?.widthCm ?? ''}">
      </div>
      <div class="field">
        <label for="p-height">Alto (cm)</label>
        <input class="input" id="p-height" name="heightCm" type="number" min="10" max="1000" step="1" value="${product?.heightCm ?? ''}">
      </div>
      <div class="field">
        <label for="p-depth">Profundidad (cm)</label>
        <input class="input" id="p-depth" name="depthCm" type="number" min="10" max="1000" step="1" value="${product?.depthCm ?? ''}">
      </div>
    </div>
    <div class="field">
      <label for="p-description">Descripción</label>
      <textarea class="textarea" id="p-description" name="description" maxlength="2000" placeholder="Características, materiales, uso recomendado…">${esc(product?.description || '')}</textarea>
    </div>
    <div class="field">
      <label for="p-image">Imagen del producto</label>
      <div class="file-drop">
        ${icon('image')}
        <div><strong>Subir imagen</strong><span>JPG, PNG o WEBP · hasta 6 MB</span></div>
        <input type="file" id="p-image" name="image" accept="image/jpeg,image/png,image/webp">
      </div>
      <div class="file-preview" id="p-preview">
        <img id="p-preview-img" src="${product?.imagePath || ''}" alt="Vista previa" ${product?.imagePath ? '' : 'style="display:none"'}>
        <span class="hint">${product?.imagePath ? 'Imagen actual. Sube otra para reemplazarla.' : 'Sin imagen cargada.'}</span>
      </div>
    </div>
    <div class="form-error" id="product-error" role="alert"></div>
  </form>`;

  const footer = `<button type="button" class="btn btn-outline" data-cancel>Cancelar</button>
    <button type="submit" class="btn btn-primary" form="product-form" id="product-submit">${isEdit ? 'Guardar cambios' : 'Crear producto'}</button>`;

  openModal({
    title: isEdit ? `Editar · ${product.name}` : 'Nuevo producto',
    size: 'modal-lg',
    body,
    footer,
    onMount(modal, close) {
      const form = modal.querySelector('#product-form');
      const errorBox = modal.querySelector('#product-error');
      const submit = modal.querySelector('#product-submit');
      modal.querySelector('[data-cancel]').addEventListener('click', close);

      form.querySelector('#p-image').addEventListener('change', () => {
        const file = form.querySelector('#p-image').files[0];
        if (!file) return;
        const image = form.querySelector('#p-preview-img');
        image.src = URL.createObjectURL(file);
        image.style.display = '';
      });

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        errorBox.classList.remove('is-visible');
        const name = form.elements.name.value.trim();
        const category = form.category.value.trim();
        const price = Number(form.price.value);
        if (!name || !category) {
          errorBox.textContent = 'Completa el nombre y la categoría del producto.';
          errorBox.classList.add('is-visible');
          return;
        }
        if (!price || price <= 0) {
          errorBox.textContent = 'Ingresa un precio base válido.';
          errorBox.classList.add('is-visible');
          return;
        }
        submit.disabled = true;
        submit.textContent = 'Guardando…';
        try {
          const formData = new FormData(form);
          if (isEdit) {
            await api.patch(`/api/admin/products/${product.id}`, formData);
          } else {
            await api.post('/api/admin/products', formData);
          }
          close();
          toast(isEdit ? 'Producto actualizado.' : 'Producto agregado al catálogo.');
          await onSaved();
        } catch (error) {
          errorBox.textContent = error.message;
          errorBox.classList.add('is-visible');
          submit.disabled = false;
          submit.textContent = isEdit ? 'Guardar cambios' : 'Crear producto';
        }
      });
    }
  });
}

export async function renderProducts(app) {
  const employee = await getSession();
  if (!employee) return;
  document.title = 'Productos · Panel interno';

  const meta = {
    active: 'products',
    title: 'Productos',
    subtitle: 'Catálogo, precios y disponibilidad de la tienda',
    actions: `<button type="button" class="btn btn-primary btn-sm" id="new-product">${icon('plus')} Nuevo producto</button>`
  };

  app.innerHTML = loadingShell(employee, defaultStats(), meta);

  let products;
  let stats;
  try {
    const [data, statsResult] = await Promise.all([api.get('/api/admin/products'), api.get('/api/admin/stats')]);
    products = data.products;
    stats = statsResult;
  } catch (error) {
    showViewError(app, employee, defaultStats(), meta, error);
    return;
  }

  const categories = categoriesOf(products);
  let search = '';

  const content = `<div class="stat-grid">
      ${statCard('Productos activos', products.filter((product) => product.active).length, `de ${products.length} registrados`)}
      ${statCard('Categorías', categories.length, 'Líneas en catálogo')}
      ${statCard('Sin stock', products.filter((product) => product.active && product.stock === 0).length, 'Se cotizan por encargo')}
      ${statCard('Cotizaciones pendientes', stats.quotes?.pendiente || 0, 'Requieren atención')}
    </div>
    <div class="panel">
      <div class="panel-head">
        <h2>Catálogo</h2>
        <div class="search-box" style="width: 280px">
          ${icon('search')}
          <input type="search" id="product-search" placeholder="Buscar producto" aria-label="Buscar producto">
        </div>
      </div>
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Producto</th>
              <th>Categoría</th>
              <th class="num">Precio base</th>
              <th class="num">Stock</th>
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>
          <tbody id="products-body"></tbody>
        </table>
      </div>
    </div>`;

  app.innerHTML = shellHtml(employee, stats, { ...meta, content });

  const tbody = document.getElementById('products-body');
  const searchInput = document.getElementById('product-search');
  const reload = () => renderProducts(app);

  function renderRows() {
    const term = search.toLowerCase();
    const visible = products.filter(
      (product) =>
        !term ||
        [product.name, product.category, product.sku, product.material]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term))
    );
    if (!visible.length) {
      tbody.innerHTML = `<tr><td colspan="6">${emptyState(
        'Sin productos',
        'Agrega un producto nuevo o ajusta la búsqueda.'
      )}</td></tr>`;
      return;
    }
    tbody.innerHTML = visible
      .map(
        (product) => `<tr>
          <td>
            <div class="thumb-cell">
              ${imgTag(product.imagePath, product.name, 'thumb')}
              <div class="cell-stack">
                <span class="cell-strong">${esc(product.name)}</span>
                <span>${esc(product.sku || 'Sin SKU')}</span>
              </div>
            </div>
          </td>
          <td>${esc(product.category)}</td>
          <td class="num">${money(product.priceCents)}</td>
          <td class="num">${product.stock}</td>
          <td>${product.active ? '<span class="badge badge-aceptada">Activo</span>' : '<span class="badge badge-rechazada">Inactivo</span>'}</td>
          <td class="actions">
            <button type="button" class="btn btn-outline btn-sm" data-edit="${product.id}">${icon('edit')} Editar</button>
            <button type="button" class="btn btn-ghost btn-sm" data-toggle="${product.id}">${product.active ? 'Desactivar' : 'Reactivar'}</button>
          </td>
        </tr>`
      )
      .join('');
  }

  searchInput.addEventListener(
    'input',
    debounce(() => {
      search = searchInput.value.trim();
      renderRows();
    }, 200)
  );

  tbody.addEventListener('click', async (event) => {
    const editButton = event.target.closest('[data-edit]');
    if (editButton) {
      const product = products.find((item) => item.id === Number(editButton.dataset.edit));
      if (product) openProductForm(product, categories, reload);
      return;
    }
    const toggleButton = event.target.closest('[data-toggle]');
    if (toggleButton) {
      const product = products.find((item) => item.id === Number(toggleButton.dataset.toggle));
      if (!product) return;
      const confirmed = await confirmDialog({
        title: product.active ? 'Desactivar producto' : 'Reactivar producto',
        message: product.active
          ? `“${product.name}” dejará de mostrarse en la tienda, pero se conservará su historial.`
          : `“${product.name}” volverá a mostrarse en el catálogo público.`,
        confirmLabel: product.active ? 'Desactivar' : 'Reactivar',
        danger: product.active
      });
      if (!confirmed) return;
      try {
        await api.patch(`/api/admin/products/${product.id}`, { active: !product.active });
        toast(product.active ? 'Producto desactivado.' : 'Producto reactivado.');
        await reload();
      } catch (error) {
        toast(error.message, 'error');
      }
    }
  });

  document.getElementById('new-product').addEventListener('click', () => {
    openProductForm(null, categories, reload);
  });

  renderRows();
}

/* ==========================================================================
   Clientes
   ========================================================================== */

const CLIENT_TABS = [
  { key: 'todos', label: 'Todos' },
  { key: 'con_cuenta', label: 'Con cuenta' },
  { key: 'recurrentes', label: 'Recurrentes' },
  { key: 'sin_cuenta', label: 'Sin cuenta' }
];

export async function renderClients(app) {
  const employee = await getSession();
  if (!employee) return;
  document.title = 'Clientes · Panel interno';

  const meta = {
    active: 'clients',
    title: 'Clientes',
    subtitle: 'Agenda de clientes con o sin cuenta y detección de recurrentes'
  };

  app.innerHTML = loadingShell(employee, defaultStats(), meta);

  let clients;
  let stats;
  try {
    const [data, statsResult] = await Promise.all([api.get('/api/admin/clients'), api.get('/api/admin/stats')]);
    clients = data.clients;
    stats = statsResult;
  } catch (error) {
    showViewError(app, employee, defaultStats(), meta, error);
    return;
  }

  let filter = 'todos';
  let search = '';

  const withAccount = clients.filter((client) => client.hasAccount).length;
  const recurrents = clients.filter((client) => client.isVip).length;
  const counts = {
    todos: clients.length,
    con_cuenta: withAccount,
    recurrentes: recurrents,
    sin_cuenta: clients.length - withAccount
  };

  const content = `<div class="stat-grid">
      ${statCard('Clientes', clients.length, 'Registrados en la tienda')}
      ${statCard('Con cuenta', withAccount, 'Pueden seguir su historial')}
      ${statCard('Recurrentes', recurrents, 'Tres o más pedidos entregados')}
      ${statCard('Sin cuenta', counts.sin_cuenta, 'Cotizan como invitados')}
    </div>
    <div class="toolbar">
      <div class="tabs">
        ${CLIENT_TABS.map(
          (tab) =>
            `<button type="button" class="tab${tab.key === filter ? ' is-active' : ''}" data-client-filter="${tab.key}">${tab.label}<span class="count">${counts[tab.key]}</span></button>`
        ).join('')}
      </div>
      <div class="search-box" style="max-width: 330px">
        ${icon('search')}
        <input type="search" id="client-search" placeholder="Buscar por nombre, WhatsApp o correo" autocomplete="off" aria-label="Buscar clientes">
      </div>
    </div>
    <div class="panel">
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Cliente</th>
              <th>WhatsApp</th>
              <th>Dirección</th>
              <th>Cuenta</th>
              <th class="num">Cotizaciones</th>
              <th class="num">Pedidos</th>
              <th>Última actividad</th>
              <th></th>
            </tr>
          </thead>
          <tbody id="clients-body"></tbody>
        </table>
      </div>
    </div>`;

  app.innerHTML = shellHtml(employee, stats, { ...meta, content });

  const tbody = document.getElementById('clients-body');
  const searchInput = document.getElementById('client-search');

  function renderRows() {
    const term = search.trim().toLowerCase();
    const visible = clients.filter((client) => {
      if (filter === 'con_cuenta' && !client.hasAccount) return false;
      if (filter === 'sin_cuenta' && client.hasAccount) return false;
      if (filter === 'recurrentes' && !client.isVip) return false;
      if (!term) return true;
      return `${client.name} ${client.phone} ${client.email || ''}`.toLowerCase().includes(term);
    });

    if (!visible.length) {
      tbody.innerHTML = `<tr><td colspan="8">${emptyState(
        'Sin clientes en esta vista',
        'Los clientes aparecen aquí cuando envían su primera cotización, con o sin cuenta.'
      )}</td></tr>`;
      return;
    }

    tbody.innerHTML = visible
      .map(
        (client) => `<tr class="row-link" data-id="${client.id}">
          <td>
            <div class="cell-stack">
              <span class="cell-strong">${esc(client.name)}</span>
              <span>${esc(client.email || 'Sin correo')}</span>
            </div>
          </td>
          <td>${esc(phoneDisplay(client.phone))}</td>
          <td>${client.address ? esc(client.address) : '<span class="hint">Sin dirección</span>'}</td>
          <td>${clientBadges(client)}</td>
          <td class="num">${client.quoteCount}</td>
          <td class="num">${client.orderCount}${
            client.deliveredOrders
              ? `<span class="hint" style="display: block">${client.deliveredOrders} entregado(s)</span>`
              : ''
          }</td>
          <td class="num">${client.lastActivityAt ? esc(dateTime(client.lastActivityAt)) : '—'}</td>
          <td class="actions"><a class="btn btn-outline btn-sm" href="#/empleado/clientes/${client.id}">Ver ficha</a></td>
        </tr>`
      )
      .join('');
  }

  document.querySelectorAll('[data-client-filter]').forEach((tab) => {
    tab.addEventListener('click', () => {
      filter = tab.dataset.clientFilter;
      document.querySelectorAll('[data-client-filter]').forEach((other) => {
        other.classList.toggle('is-active', other === tab);
      });
      renderRows();
    });
  });

  searchInput.addEventListener(
    'input',
    debounce(() => {
      search = searchInput.value;
      renderRows();
    }, 200)
  );

  tbody.addEventListener('click', (event) => {
    if (event.target.closest('a')) return;
    const row = event.target.closest('tr[data-id]');
    if (row) location.hash = `#/empleado/clientes/${row.dataset.id}`;
  });

  renderRows();
}

export async function renderClientDetail(app, clientId) {
  const employee = await getSession();
  if (!employee) return;
  document.title = 'Ficha de cliente · Panel interno';

  const meta = {
    active: 'clients',
    title: 'Ficha de cliente',
    subtitle: 'Datos de contacto, cotizaciones y pedidos',
    actions: '<a class="btn btn-outline btn-sm" href="#/empleado/clientes">Volver a clientes</a>'
  };

  app.innerHTML = loadingShell(employee, defaultStats(), meta);

  let data;
  let stats;
  try {
    [data, stats] = await Promise.all([api.get(`/api/admin/clients/${clientId}`), api.get('/api/admin/stats')]);
  } catch (error) {
    showViewError(app, employee, defaultStats(), meta, error);
    return;
  }

  const { client, quotes, orders, vipThreshold } = data;
  const canOpenQuotes = employee.role !== 'logistica';

  const quotesHtml = quotes.length
    ? quotes
        .map(
          (quote) => `<tr class="row-link" data-quote="${quote.id}">
            <td><span class="code">${esc(quote.code)}</span></td>
            <td>${esc(quote.title)}</td>
            <td>${statusBadge(quote.status)}</td>
            <td class="num">${quote.quotedPriceCents ? money(quote.quotedPriceCents) : '—'}</td>
          </tr>`
        )
        .join('')
    : `<tr><td colspan="4">${emptyState('Sin cotizaciones', 'Este cliente todavía no envió solicitudes.')}</td></tr>`;

  const ordersHtml = orders.length
    ? orders
        .map(
          (order) => `<tr class="row-link" data-order="${order.id}">
            <td><span class="code">${esc(order.code)}</span></td>
            <td>${esc(order.title)}</td>
            <td>${statusBadge(order.status, 'order')}</td>
            <td class="num">${money(order.totalCents)}</td>
          </tr>`
        )
        .join('')
    : `<tr><td colspan="4">${emptyState('Sin pedidos', 'Cuando una cotización se convierta en pedido aparecerá aquí.')}</td></tr>`;

  const progress = vipThreshold
    ? `<div class="vip-progress" role="progressbar" aria-valuemin="0" aria-valuemax="${vipThreshold}" aria-valuenow="${Math.min(client.deliveredOrders, vipThreshold)}">
        <span style="width: ${Math.min(100, Math.round((client.deliveredOrders / vipThreshold) * 100))}%"></span>
      </div>
      <p class="hint">${client.deliveredOrders} de ${vipThreshold} pedidos entregados${
        client.isVip ? ' · ya es cliente recurrente' : ''
      }</p>`
    : '';

  const content = `<a class="back-link" href="#/empleado/clientes">${icon('arrowLeft')} Volver a clientes</a>
    <div class="page-head">
      <div>
        <h2>${esc(client.name)}</h2>
        <p class="sub">${esc(phoneDisplay(client.phone))}${client.email ? ` · ${esc(client.email)}` : ''}</p>
      </div>
      <div class="spacer"></div>
      ${clientBadges(client)}
    </div>
    <div class="stat-grid">
      ${statCard('Cotizaciones', client.quoteCount, 'Solicitudes recibidas')}
      ${statCard('Pedidos', client.orderCount, 'Órdenes generadas')}
      ${statCard('Entregados', client.deliveredOrders, 'Base para la etiqueta recurrente')}
      ${statCard('Cuenta', client.hasAccount ? 'Activa' : 'Sin cuenta', client.hasAccount ? 'Sigue su historial en línea' : 'Cotiza como invitado')}
    </div>
    <div class="detail-grid">
      <div>
        <div class="card">
          <div class="card-head"><h3>Datos del cliente</h3>${clientBadges(client)}</div>
          <div class="info-list">
            <div class="info-row"><span>WhatsApp</span><strong>${esc(phoneDisplay(client.phone))}</strong></div>
            <div class="info-row"><span>Correo</span><strong>${esc(client.email || '—')}</strong></div>
            <div class="info-row"><span>Dirección de entrega</span><strong>${esc(client.address || 'Sin dirección registrada')}</strong></div>
            <div class="info-row"><span>Cliente desde</span><strong>${esc(dateTime(client.createdAt))}</strong></div>
            <div class="info-row"><span>Última actividad</span><strong>${client.lastActivityAt ? esc(dateTime(client.lastActivityAt)) : '—'}</strong></div>
          </div>
          ${progress}
          <div class="client-actions">
            <a class="btn btn-success btn-sm" href="${waChatLink(client.phone)}" target="_blank" rel="noopener">${icon('message')} WhatsApp</a>
            <a class="btn btn-outline btn-sm" href="tel:+${esc(client.phone)}">${icon('phone')} Llamar</a>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>Cotizaciones</h3><span class="card-sub">${quotes.length} registro(s)</span></div>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Código</th><th>Mueble</th><th>Estado</th><th class="num">Precio</th></tr></thead>
              <tbody>${quotesHtml}</tbody>
            </table>
          </div>
        </div>
      </div>

      <div>
        <div class="card">
          <div class="card-head"><h3>Pedidos</h3><span class="card-sub">${orders.length} registro(s)</span></div>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Código</th><th>Mueble</th><th>Estado</th><th class="num">Total</th></tr></thead>
              <tbody>${ordersHtml}</tbody>
            </table>
          </div>
        </div>
      </div>
    </div>`;

  app.innerHTML = shellHtml(employee, stats, { ...meta, content });

  if (canOpenQuotes) {
    document.querySelectorAll('tr[data-quote]').forEach((row) => {
      row.addEventListener('click', () => {
        location.hash = `#/empleado/cotizaciones/${row.dataset.quote}`;
      });
    });
  }
  document.querySelectorAll('tr[data-order]').forEach((row) => {
    row.addEventListener('click', () => {
      location.hash = `#/empleado/pedidos/${row.dataset.order}`;
    });
  });
}

/* ==========================================================================
   Pedidos
   ========================================================================== */

const ORDER_TABS = [
  { key: 'activos', label: 'En curso' },
  { key: 'finalizados', label: 'Finalizados' },
  { key: 'todos', label: 'Todos' }
];

export async function renderOrders(app) {
  const employee = await getSession();
  if (!employee) return;
  document.title = 'Pedidos · Panel interno';

  const meta = {
    active: 'orders',
    title: 'Pedidos',
    subtitle: 'Seguimiento de entregas y avisos automáticos al cliente'
  };

  app.innerHTML = loadingShell(employee, defaultStats(), meta);

  let orders;
  let stats;
  try {
    const [data, statsResult] = await Promise.all([api.get('/api/admin/orders'), api.get('/api/admin/stats')]);
    orders = data.orders;
    stats = statsResult;
  } catch (error) {
    showViewError(app, employee, defaultStats(), meta, error);
    return;
  }

  let filter = 'activos';
  const isActive = (order) => !['entregado', 'cancelado'].includes(order.status);
  const isFinished = (order) => !isActive(order);

  const content = `<div class="stat-grid">
      ${statCard('En curso', orders.filter(isActive).length, 'En preparación o ruta')}
      ${statCard('En ruta', orders.filter((order) => order.status === 'en_ruta').length, 'Próximos a entregar')}
      ${statCard('Finalizados', orders.filter(isFinished).length, 'Entregados o cancelados')}
      ${statCard('Cotizaciones pendientes', stats.quotes?.pendiente || 0, 'Por atender')}
    </div>
    <div class="toolbar">
      <div class="tabs">
        ${ORDER_TABS.map(
          (tab) =>
            `<button type="button" class="tab${tab.key === filter ? ' is-active' : ''}" data-order-filter="${tab.key}">${tab.label}<span class="count">${
              tab.key === 'activos'
                ? orders.filter(isActive).length
                : tab.key === 'finalizados'
                  ? orders.filter(isFinished).length
                  : orders.length
            }</span></button>`
        ).join('')}
      </div>
    </div>
    <div class="panel">
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Pedido</th>
              <th>Cliente</th>
              <th>Mueble</th>
              <th>Entrega</th>
              <th>Estado</th>
              <th class="num">Total</th>
              <th></th>
            </tr>
          </thead>
          <tbody id="orders-body"></tbody>
        </table>
      </div>
    </div>`;

  app.innerHTML = shellHtml(employee, stats, { ...meta, content });

  const tbody = document.getElementById('orders-body');

  function renderRows() {
    const visible = orders.filter((order) => {
      if (filter === 'todos') return true;
      if (filter === 'activos') return isActive(order);
      return isFinished(order);
    });
    if (!visible.length) {
      const emptyCopy =
        filter === 'activos'
          ? 'Los pedidos en curso aparecen aquí. Los entregados y cancelados pasan a Finalizados.'
          : filter === 'finalizados'
            ? 'Los pedidos entregados o cancelados se guardan en esta zona.'
            : 'Los pedidos se generan desde una cotización con precios aceptada por el cliente.';
      tbody.innerHTML = `<tr><td colspan="7">${emptyState('Sin pedidos en esta vista', emptyCopy)}</td></tr>`;
      return;
    }
    tbody.innerHTML = visible
      .map(
        (order) => `<tr class="row-link" data-id="${order.id}">
          <td><span class="code">${esc(order.code)}</span></td>
          <td>
            <div class="cell-stack">
              <span class="cell-strong">${esc(order.client.name)}${
                order.client.isVip
                  ? '<span class="badge badge-vip" style="margin-left: 8px">Recurrente</span>'
                  : order.client.hasAccount
                    ? '<span class="badge badge-account" style="margin-left: 8px">Con cuenta</span>'
                    : ''
              }</span>
              <span>${esc(phoneDisplay(order.client.phone))}</span>
            </div>
          </td>
          <td>${esc(order.title)}</td>
          <td class="num">${order.promisedDate ? esc(dateOnly(order.promisedDate)) : '—'}</td>
          <td>${statusBadge(order.status, 'order')}</td>
          <td class="num">${money(order.totalCents)}</td>
          <td class="actions"><a class="btn btn-outline btn-sm" href="#/empleado/pedidos/${order.id}">Gestionar</a></td>
        </tr>`
      )
      .join('');
  }

  document.querySelectorAll('[data-order-filter]').forEach((tab) => {
    tab.addEventListener('click', () => {
      filter = tab.dataset.orderFilter;
      document.querySelectorAll('[data-order-filter]').forEach((other) => {
        other.classList.toggle('is-active', other === tab);
      });
      renderRows();
    });
  });

  tbody.addEventListener('click', (event) => {
    if (event.target.closest('a')) return;
    const row = event.target.closest('tr[data-id]');
    if (row) location.hash = `#/empleado/pedidos/${row.dataset.id}`;
  });

  renderRows();
}

export async function renderOrderDetail(app, orderId) {
  const employee = await getSession();
  if (!employee) return;
  document.title = 'Detalle de pedido · Panel interno';

  const meta = {
    active: 'orders',
    title: 'Detalle de pedido',
    subtitle: 'Actualiza el estado y mantén informado al cliente',
    actions: '<a class="btn btn-outline btn-sm" href="#/empleado/pedidos">Volver a la lista</a>'
  };

  app.innerHTML = loadingShell(employee, defaultStats(), meta);

  let data;
  let stats;
  try {
    [data, stats] = await Promise.all([api.get(`/api/admin/orders/${orderId}`), api.get('/api/admin/stats')]);
  } catch (error) {
    showViewError(app, employee, defaultStats(), meta, error);
    return;
  }

  const { order, notifications, quote } = data;
  const reload = () => renderOrderDetail(app, orderId);
  const currentIndex = ORDER_FLOW.indexOf(order.status);
  const nextStatus = currentIndex >= 0 ? ORDER_FLOW[currentIndex + 1] : null;
  const statusOptions = nextStatus ? [order.status, nextStatus, 'cancelado'] : [order.status];

  const stepper =
    order.status === 'cancelado'
      ? '<span class="badge badge-cancelado">Pedido cancelado</span>'
      : `<div class="stepper">${ORDER_FLOW.map((step, index) => {
          const state = index < currentIndex ? 'is-done' : index === currentIndex ? 'is-current' : '';
          return `<span class="stepper-step ${state}"><i>${index < currentIndex ? '✓' : index + 1}</i>${ORDER_STATUS[step]}</span>`;
        }).join('')}</div>`;

  const notificationsHtml = notifications.length
    ? `<ul class="timeline">${notifications
        .map(
          (notification) => `<li>
            <time>${esc(dateTime(notification.createdAt))}</time>
            <strong>${
              notification.status === 'enviado'
                ? 'Enviado por WhatsApp'
                : notification.status === 'error'
                  ? 'Error de envío'
                  : 'Enlace generado'
            }</strong>
            <p>${esc(notification.message.split('\n').slice(0, 3).join(' '))}…</p>
            <details class="message-preview">
              <summary>Ver mensaje completo</summary>
              <pre>${esc(notification.message)}</pre>
            </details>
            ${
              notification.whatsappUrl
                ? `<a class="wa-link" href="${esc(notification.whatsappUrl)}" target="_blank" rel="noopener">${icon('message')} Abrir WhatsApp</a>`
                : ''
            }
          </li>`
        )
        .join('')}</ul>`
    : '<p class="card-sub">Aún no se enviaron avisos para este pedido.</p>';

  const content = `<a class="back-link" href="#/empleado/pedidos">${icon('arrowLeft')} Volver a pedidos</a>
    <div class="page-head">
      <div>
        <h2>${esc(order.code)} · ${esc(order.title)}</h2>
        <p class="sub">Cliente: ${esc(order.client.name)} · ${esc(phoneDisplay(order.client.phone))}</p>
      </div>
      <div class="spacer"></div>
      ${statusBadge(order.status, 'order')}
    </div>

    <div class="detail-grid">
      <div>
        <div class="card">
          <div class="card-head"><h3>Seguimiento de entrega</h3></div>
          ${stepper}
          <form id="order-status-form" class="form-grid" style="margin-top: 8px">
            <div class="field-row">
              <div class="field">
                <label for="order-status">Nuevo estado</label>
                <select class="select" id="order-status" name="status">
                  ${statusOptions
                    .map(
                      (value) =>
                        `<option value="${value}"${value === order.status ? ' selected' : ''}>${ORDER_STATUS[value]}${
                          value === 'cancelado' ? ' · cierra el pedido' : ''
                        }</option>`
                    )
                    .join('')}
                </select>
                <span class="hint">${
                  nextStatus
                    ? 'El pedido avanza etapa por etapa; también puedes cancelarlo.'
                    : 'El pedido está finalizado y no admite más cambios de estado.'
                }</span>
              </div>
              <div class="field">
                <label for="order-promised">Fecha estimada</label>
                <input class="input" id="order-promised" name="promisedDate" type="date" value="${order.promisedDate || ''}">
              </div>
            </div>
            <div class="field">
              <label for="order-address-edit">Dirección de entrega</label>
              <input class="input" id="order-address-edit" name="deliveryAddress" maxlength="250" value="${esc(order.deliveryAddress || '')}" placeholder="Calle, número, distrito">
            </div>
            <div class="field">
              <label for="order-notes-edit">Notas internas</label>
              <textarea class="textarea" id="order-notes-edit" name="notes" maxlength="1000" style="min-height: 76px" placeholder="Incidencias, coordinación, referencias…">${esc(order.notes || '')}</textarea>
            </div>
            <div class="form-error" id="order-error" role="alert"></div>
            <button type="submit" class="btn btn-primary" id="order-save">Guardar y avisar por WhatsApp</button>
            <p class="hint">Si cambias el estado, se generará automáticamente un mensaje de WhatsApp para el cliente. Si solo editas la dirección o la fecha, no se envía ningún aviso.</p>
          </form>
        </div>

        <div class="card">
          <div class="card-head"><h3>Historial de avisos</h3><span class="card-sub">${notifications.length} registro(s)</span></div>
          ${notificationsHtml}
        </div>
      </div>

      <div>
        <div class="card">
          <div class="card-head"><h3>Cliente</h3>${clientBadges(order.client)}</div>
          <div class="client-card">
            <span class="avatar">${esc(initials(order.client.name))}</span>
            <div>
              <strong>${esc(order.client.name)}</strong>
              <span>${esc(phoneDisplay(order.client.phone))}${order.client.email ? ` · ${esc(order.client.email)}` : ''}</span>
            </div>
          </div>
          ${
            order.client.address
              ? `<div class="client-address">${icon('mapPin')}<span>${esc(order.client.address)}</span></div>`
              : ''
          }
          <div class="client-actions">
            <a class="btn btn-success btn-sm" href="${waChatLink(order.client.phone)}" target="_blank" rel="noopener">${icon('message')} Escribir por WhatsApp</a>
            <a class="btn btn-outline btn-sm" href="tel:+${esc(order.client.phone)}">${icon('phone')} Llamar</a>
            <a class="btn btn-outline btn-sm" href="#/empleado/clientes/${order.client.id}">${icon('user')} Ver ficha</a>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>Resumen del pedido</h3></div>
          <div class="info-list">
            <div class="info-row"><span>Total</span><strong>${money(order.totalCents)}</strong></div>
            <div class="info-row"><span>Estado</span><strong>${esc(statusLabel(order.status, 'order'))}</strong></div>
            <div class="info-row"><span>Entrega estimada</span><strong>${order.promisedDate ? esc(dateOnly(order.promisedDate)) : 'Por coordinar'}</strong></div>
            <div class="info-row"><span>Dirección</span><strong>${esc(order.deliveryAddress || 'Por coordinar')}</strong></div>
            <div class="info-row"><span>Creado</span><strong>${esc(dateTime(order.createdAt))}</strong></div>
          </div>
        </div>

        ${
          quote
            ? `<div class="card">
                <div class="card-head"><h3>Cotización de origen</h3></div>
                <div class="info-list">
                  <div class="info-row"><span>Código</span><strong>${esc(quote.code)}</strong></div>
                  <div class="info-row"><span>Medidas</span><strong>${esc(dims(quote))}</strong></div>
                  <div class="info-row"><span>Material</span><strong>${esc(quote.material || 'A elección')}</strong></div>
                  <div class="info-row"><span>Acabado</span><strong>${esc(quote.color || 'A elección')}</strong></div>
                  <div class="info-row"><span>Cantidad</span><strong>${esc(quantityLabel(quote.quantity))}</strong></div>
                </div>
                ${
                  quote.referenceImage
                    ? `<div class="reference-thumb" data-image="${esc(quote.referenceImage)}">
                        ${imgTag(quote.referenceImage, 'Referencia del cliente')}
                        <div><strong>Imagen de referencia</strong><span>Haz clic para ampliar</span></div>
                      </div>`
                    : ''
                }
                <a class="btn btn-outline btn-block btn-sm" style="margin-top: 16px" href="#/empleado/cotizaciones/${quote.id}">Ver cotización completa</a>
              </div>`
            : ''
        }
      </div>
    </div>`;

  app.innerHTML = shellHtml(employee, stats, { ...meta, content });

  document.querySelector('[data-image]')?.addEventListener('click', (event) => {
    imageModal(event.currentTarget.dataset.image);
  });

  const form = document.getElementById('order-status-form');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const errorBox = document.getElementById('order-error');
    const button = document.getElementById('order-save');
    errorBox.classList.remove('is-visible');
    button.disabled = true;
    button.textContent = 'Guardando…';
    try {
      const result = await api.patch(`/api/admin/orders/${order.id}`, {
        status: form.status.value,
        deliveryAddress: form.deliveryAddress.value.trim(),
        promisedDate: form.promisedDate.value || null,
        notes: form.notes.value.trim()
      });
      if (result.notification) {
        toast('Estado actualizado. Aviso generado.');
        showWhatsAppResult({
          title: `Pedido ${order.code} · aviso al cliente`,
          message: result.notification.message,
          whatsapp: result.whatsapp
        });
      } else {
        toast('Datos del pedido actualizados.');
      }
      await reload();
    } catch (error) {
      errorBox.textContent = error.message;
      errorBox.classList.add('is-visible');
      button.disabled = false;
      button.textContent = 'Guardar y avisar por WhatsApp';
    }
  });
}

/* ==========================================================================
   Usuarios (solo administración)
   ========================================================================== */

const ROLE_BADGE = {
  admin: 'badge-en_revision',
  vendedor: 'badge-cotizada',
  logistica: 'badge-en_ruta'
};

function openUserForm(user, onSaved) {
  const isEdit = Boolean(user);
  const body = `<form id="user-form" class="form-grid">
    <div class="field-row">
      <div class="field">
        <label for="u-name">Nombre completo <span class="req">*</span></label>
        <input class="input" id="u-name" name="name" maxlength="80" required value="${esc(user?.name || '')}" placeholder="María Torres">
      </div>
      <div class="field">
        <label for="u-email">Correo electrónico <span class="req">*</span></label>
        <input class="input" id="u-email" name="email" type="email" maxlength="120" required value="${esc(user?.email || '')}" placeholder="nombre@santacecilia.pe" ${isEdit ? 'disabled' : ''}>
        ${isEdit ? '<span class="hint">El correo identificador de la cuenta no se modifica.</span>' : ''}
      </div>
    </div>
    <div class="field-row">
      <div class="field">
        <label for="u-role">Rol <span class="req">*</span></label>
        <select class="select" id="u-role" name="role">
          <option value="vendedor"${user?.role !== 'logistica' ? ' selected' : ''}>Ventas · cotizaciones, catálogo y pedidos</option>
          <option value="logistica"${user?.role === 'logistica' ? ' selected' : ''}>Logística · solo pedidos y entregas</option>
        </select>
      </div>
      <div class="field">
        <label for="u-password">${isEdit ? 'Nueva contraseña (opcional)' : 'Contraseña'} ${isEdit ? '' : '<span class="req">*</span>'}</label>
        <input class="input" id="u-password" name="password" type="password" minlength="8" maxlength="100" autocomplete="new-password" ${isEdit ? '' : 'required'} placeholder="Mínimo 8 caracteres">
      </div>
    </div>
    ${
      isEdit
        ? `<div class="field">
            <label for="u-active">Estado de la cuenta</label>
            <select class="select" id="u-active" name="active">
              <option value="true"${user.active ? ' selected' : ''}>Activa · puede iniciar sesión</option>
              <option value="false"${user.active ? '' : ' selected'}>Inactiva · sin acceso al panel</option>
            </select>
          </div>`
        : '<p class="card-sub">Solo puedes crear cuentas de Ventas o Logística. La cuenta se crea activa.</p>'
    }
    <div class="form-error" id="user-error" role="alert"></div>
  </form>`;

  const footer = `<button type="button" class="btn btn-outline" data-cancel>Cancelar</button>
    <button type="submit" class="btn btn-primary" form="user-form" id="user-submit">${isEdit ? 'Guardar cambios' : 'Crear usuario'}</button>`;

  openModal({
    title: isEdit ? `Editar · ${user.name}` : 'Nuevo usuario',
    size: 'modal-lg',
    body,
    footer,
    onMount(modal, close) {
      const form = modal.querySelector('#user-form');
      const errorBox = modal.querySelector('#user-error');
      const submit = modal.querySelector('#user-submit');
      modal.querySelector('[data-cancel]').addEventListener('click', close);

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        errorBox.classList.remove('is-visible');
        const name = form.elements.name.value.trim();
        const password = form.password.value;
        if (name.length < 3) {
          errorBox.textContent = 'Ingresa el nombre completo del usuario.';
          errorBox.classList.add('is-visible');
          return;
        }
        if (!isEdit && password.length < 8) {
          errorBox.textContent = 'La contraseña debe tener al menos 8 caracteres.';
          errorBox.classList.add('is-visible');
          return;
        }
        submit.disabled = true;
        submit.textContent = 'Guardando…';
        try {
          if (isEdit) {
            const payload = { name, role: form.role.value, active: form.active.value === 'true' };
            if (password) payload.password = password;
            await api.patch(`/api/admin/users/${user.id}`, payload);
          } else {
            await api.post('/api/admin/users', {
              name,
              email: form.email.value.trim(),
              role: form.role.value,
              password
            });
          }
          close();
          toast(isEdit ? 'Usuario actualizado.' : 'Usuario creado.');
          await onSaved();
        } catch (error) {
          errorBox.textContent = error.message;
          errorBox.classList.add('is-visible');
          submit.disabled = false;
          submit.textContent = isEdit ? 'Guardar cambios' : 'Crear usuario';
        }
      });
    }
  });
}

export async function renderUsers(app) {
  const employee = await getSession();
  if (!employee) return;
  document.title = 'Usuarios · Panel interno';

  const meta = {
    active: 'users',
    title: 'Usuarios',
    subtitle: 'Cuentas del personal y permisos de acceso',
    actions: `<button type="button" class="btn btn-primary btn-sm" id="new-user">${icon('plus')} Nuevo usuario</button>`
  };

  app.innerHTML = loadingShell(employee, defaultStats(), meta);

  let employees;
  let stats;
  try {
    const [data, statsResult] = await Promise.all([api.get('/api/admin/users'), api.get('/api/admin/stats')]);
    employees = data.employees;
    stats = statsResult;
  } catch (error) {
    showViewError(app, employee, defaultStats(), meta, error);
    return;
  }

  const activeOfRole = (role) => employees.filter((item) => item.active && item.role === role).length;

  const content = `<div class="stat-grid">
      ${statCard('Usuarios activos', employees.filter((item) => item.active).length, `de ${employees.length} registrados`)}
      ${statCard('Ventas', activeOfRole('vendedor'), 'Cotizaciones, catálogo y pedidos')}
      ${statCard('Logística', activeOfRole('logistica'), 'Solo gestión de entregas')}
      ${statCard('Administración', activeOfRole('admin'), 'Control total del panel')}
    </div>
    <div class="panel">
      <div class="panel-head">
        <h2>Equipo</h2>
        <p class="card-sub">Solo administración puede crear cuentas o cambiar sus permisos.</p>
      </div>
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Rol</th>
              <th>Estado</th>
              <th>Creado</th>
              <th></th>
            </tr>
          </thead>
          <tbody id="users-body"></tbody>
        </table>
      </div>
    </div>`;

  app.innerHTML = shellHtml(employee, stats, { ...meta, content });

  const tbody = document.getElementById('users-body');
  const reload = () => renderUsers(app);

  tbody.innerHTML = employees
    .map(
      (user) => `<tr>
        <td>
          <div class="thumb-cell">
            <span class="avatar">${esc(initials(user.name))}</span>
            <div class="cell-stack">
              <span class="cell-strong">${esc(user.name)}</span>
              <span>${esc(user.email)}</span>
            </div>
          </div>
        </td>
        <td><span class="badge ${ROLE_BADGE[user.role] || 'badge-plain'}">${esc(roleLabel(user.role))}</span></td>
        <td>${user.active ? '<span class="badge badge-aceptada">Activo</span>' : '<span class="badge badge-rechazada">Inactivo</span>'}</td>
        <td>${dateOnly(user.createdAt)}</td>
        <td class="actions">${
          user.role === 'admin'
            ? '<span class="card-sub">Cuenta principal</span>'
            : `<button type="button" class="btn btn-outline btn-sm" data-edit="${user.id}">${icon('edit')} Editar</button>
               <button type="button" class="btn btn-ghost btn-sm" data-toggle="${user.id}">${user.active ? 'Desactivar' : 'Reactivar'}</button>`
        }</td>
      </tr>`
    )
    .join('');

  tbody.addEventListener('click', async (event) => {
    const editButton = event.target.closest('[data-edit]');
    if (editButton) {
      const user = employees.find((item) => item.id === Number(editButton.dataset.edit));
      if (user) openUserForm(user, reload);
      return;
    }
    const toggleButton = event.target.closest('[data-toggle]');
    if (toggleButton) {
      const user = employees.find((item) => item.id === Number(toggleButton.dataset.toggle));
      if (!user) return;
      const confirmed = await confirmDialog({
        title: user.active ? 'Desactivar usuario' : 'Reactivar usuario',
        message: user.active
          ? `“${user.name}” dejará de poder iniciar sesión en el panel. Su historial de cotizaciones y pedidos se conserva.`
          : `“${user.name}” podrá volver a iniciar sesión en el panel.`,
        confirmLabel: user.active ? 'Desactivar' : 'Reactivar',
        danger: user.active
      });
      if (!confirmed) return;
      try {
        await api.patch(`/api/admin/users/${user.id}`, { active: !user.active });
        toast(user.active ? 'Usuario desactivado.' : 'Usuario reactivado.');
        await reload();
      } catch (error) {
        toast(error.message, 'error');
      }
    }
  });

  document.getElementById('new-user').addEventListener('click', () => openUserForm(null, reload));
}

