import { api } from '../api.js';
import { esc, money, dateTime, dateOnly, statusBadge, phoneDisplay, initials } from '../utils.js';
import {
  publicHeader,
  publicFooter,
  icon,
  loadingBlock,
  errorBlock,
  emptyState,
  toast
} from '../components.js';

function authFields(mode) {
  if (mode === 'login') {
    return `<div class="field">
        <label for="email">Correo electrónico <span class="req">*</span></label>
        <input class="input" id="email" name="email" type="email" autocomplete="email" placeholder="tucorreo@ejemplo.com" required>
      </div>
      <div class="field">
        <label for="password">Contraseña <span class="req">*</span></label>
        <input class="input" id="password" name="password" type="password" autocomplete="current-password" placeholder="Tu contraseña" required>
      </div>`;
  }
  return `<div class="field">
      <label for="name">Nombre completo <span class="req">*</span></label>
      <input class="input" id="name" name="name" maxlength="80" autocomplete="name" placeholder="Ej. María López" required>
    </div>
    <div class="field-row">
      <div class="field">
        <label for="phone">WhatsApp <span class="req">*</span></label>
        <input class="input" id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="987 654 321" required>
        <span class="hint">9 dígitos, con o sin código de país.</span>
      </div>
      <div class="field">
        <label for="email">Correo electrónico <span class="req">*</span></label>
        <input class="input" id="email" name="email" type="email" autocomplete="email" placeholder="tucorreo@ejemplo.com" required>
      </div>
    </div>
    <div class="field">
      <label for="password">Contraseña <span class="req">*</span></label>
      <input class="input" id="password" name="password" type="password" autocomplete="new-password" minlength="8" placeholder="Mínimo 8 caracteres" required>
      <span class="hint">La usarás para ingresar y revisar tus cotizaciones y pedidos.</span>
    </div>
    <div class="field">
      <label for="address">Dirección de entrega (opcional)</label>
      <input class="input" id="address" name="address" maxlength="250" autocomplete="street-address" placeholder="Ej. Av. Los Maestros 123, Ica">
      <span class="hint">La usaremos para completar tus pedidos.</span>
    </div>`;
}

function renderAuth(app) {
  document.title = 'Ingresar · Muebles Santa Cecilia';
  let mode = 'login';

  app.innerHTML = `${publicHeader()}
    <main class="container account-page">
      <div class="quote-head">
        <span class="eyebrow">Mi cuenta</span>
        <h1>Sigue tus cotizaciones y pedidos</h1>
        <p>Con una cuenta ves el estado de cada solicitud y tus pedidos entregados. Al tercer pedido entregado te conviertes en cliente recurrente.</p>
      </div>
      <div class="account-layout">
        <div class="form-card">
          <div class="tabs" id="account-tabs" role="tablist">
            <button type="button" class="tab is-active" data-mode="login">Iniciar sesión</button>
            <button type="button" class="tab" data-mode="register">Crear cuenta</button>
          </div>
          <form id="account-form" novalidate>
            <div class="form-fields" id="account-fields"></div>
            <div class="form-error" id="account-error" role="alert"></div>
            <div class="form-footer">
              <button class="btn btn-primary" type="submit" id="account-submit">Entrar</button>
              <span class="hint" id="account-hint">¿Aún no tienes cuenta? Usa la pestaña Crear cuenta.</span>
            </div>
          </form>
        </div>
        <aside class="account-aside">
          <div class="vip-card">
            <span class="eyebrow">Clientes recurrentes</span>
            <h2>Tres pedidos entregados te hacen recurrente</h2>
            <p class="hint">Cuando tu cuenta acumula tres pedidos entregados, el panel interno la marca como cliente recurrente.</p>
          </div>
          <div class="card">
            <div class="card-head"><h3>¿Qué puedes ver?</h3></div>
            <ul class="trust-list">
              <li>${icon('fileText')}<span>El estado de cada cotización y su precio.</span></li>
              <li>${icon('truck')}<span>El avance de tus pedidos hasta la entrega.</span></li>
              <li>${icon('clock')}<span>Cuánto te falta para ser cliente recurrente.</span></li>
            </ul>
          </div>
        </aside>
      </div>
    </main>
    ${publicFooter()}`;

  const fields = document.getElementById('account-fields');
  const form = document.getElementById('account-form');
  const errorBox = document.getElementById('account-error');
  const submit = document.getElementById('account-submit');
  const hint = document.getElementById('account-hint');

  function showError(message) {
    errorBox.textContent = message;
    errorBox.classList.add('is-visible');
  }

  function setMode(next) {
    mode = next;
    fields.innerHTML = authFields(mode);
    submit.textContent = mode === 'login' ? 'Entrar' : 'Crear cuenta';
    hint.textContent =
      mode === 'login'
        ? '¿Aún no tienes cuenta? Usa la pestaña Crear cuenta.'
        : 'Al crear la cuenta guardamos tus datos solo para gestionar tus cotizaciones.';
    document
      .querySelectorAll('[data-mode]')
      .forEach((tab) => tab.classList.toggle('is-active', tab.dataset.mode === mode));
    errorBox.classList.remove('is-visible');
  }

  document.querySelectorAll('[data-mode]').forEach((tab) => {
    tab.addEventListener('click', () => setMode(tab.dataset.mode));
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorBox.classList.remove('is-visible');

    const payload = {
      email: form.elements.email.value.trim(),
      password: form.elements.password.value
    };
    if (mode === 'register') {
      payload.name = form.elements.name.value.trim();
      payload.phone = form.elements.phone.value.trim();
      payload.address = form.elements.address.value.trim();
    }
    if (!payload.email || !payload.password) {
      showError('Completa tu correo y contraseña.');
      return;
    }

    submit.disabled = true;
    const label = submit.textContent;
    submit.textContent = mode === 'login' ? 'Ingresando…' : 'Creando cuenta…';
    try {
      await api.post(mode === 'login' ? '/api/client/login' : '/api/client/register', payload);
      window.dispatchEvent(new Event('msc:account-changed'));
    } catch (error) {
      showError(error.message);
      submit.disabled = false;
      submit.textContent = label;
    }
  });

  setMode('login');
}

function renderDashboard(app, account, threshold, quotes, orders) {
  document.title = 'Mi cuenta · Muebles Santa Cecilia';

  const delivered = Number(account.deliveredOrders || 0);
  const missing = Math.max(0, threshold - delivered);
  const percent = threshold > 0 ? Math.min(100, Math.round((delivered / threshold) * 100)) : 0;
  const vip = Boolean(account.isVip);

  const quotesHtml = quotes.length
    ? quotes
        .map(
          (quote) => `<tr>
            <td><span class="code">${esc(quote.code)}</span></td>
            <td>
              <div class="cell-stack">
                <span class="cell-strong">${esc(quote.title)}</span>
                <span>${esc(dateTime(quote.createdAt))}</span>
              </div>
            </td>
            <td>
              ${statusBadge(quote.status)}
              ${quote.orderCode ? `<span class="hint" style="display: block; margin-top: 4px">Pedido ${esc(quote.orderCode)}</span>` : ''}
            </td>
            <td class="num">${quote.quotedPriceCents ? money(quote.quotedPriceCents) : '—'}</td>
          </tr>`
        )
        .join('')
    : `<tr><td colspan="4">${emptyState('Aún no tienes cotizaciones', 'Cuando envíes una solicitud desde el catálogo aparecerá aquí.')}</td></tr>`;

  const ordersHtml = orders.length
    ? orders
        .map(
          (order) => `<tr>
            <td><span class="code">${esc(order.code)}</span></td>
            <td>
              <div class="cell-stack">
                <span class="cell-strong">${esc(order.title)}</span>
                <span>Entrega estimada: ${order.promisedDate ? esc(dateOnly(order.promisedDate)) : 'por coordinar'}</span>
              </div>
            </td>
            <td>${statusBadge(order.status, 'order')}</td>
            <td class="num">${money(order.totalCents)}</td>
          </tr>`
        )
        .join('')
    : `<tr><td colspan="4">${emptyState('Aún no tienes pedidos', 'Cuando una cotización se convierta en pedido podrás seguir su avance aquí.')}</td></tr>`;

  app.innerHTML = `${publicHeader()}
    <main class="container account-page">
      <div class="account-head">
        <div class="account-head-id">
          <span class="avatar account-head-avatar">${esc(initials(account.name))}</span>
          <div>
            <span class="eyebrow">Mi cuenta${vip ? ' · Cliente recurrente' : ''}</span>
            <h1 id="account-greeting">Hola, ${esc(account.name.split(' ')[0])}</h1>
            <p class="muted">${esc(account.email)} · ${esc(phoneDisplay(account.phone))}</p>
          </div>
        </div>
        <div class="account-actions">
          <a class="btn btn-primary" href="#/cotizar">Nueva cotización</a>
          <button type="button" class="btn btn-outline" id="account-logout">${icon('logout')} Cerrar sesión</button>
        </div>
      </div>

      <div class="vip-card${vip ? ' is-vip' : ''}">
        <div class="vip-card-head">
          <div>
            <span class="eyebrow">Programa de clientes</span>
            <h2>${vip ? 'Eres cliente recurrente' : 'Vas camino a ser cliente recurrente'}</h2>
          </div>
          ${vip ? '<span class="badge badge-vip">Cliente recurrente</span>' : ''}
        </div>
        <p>${
          vip
            ? 'Tu cuenta ya tiene la etiqueta de cliente recurrente; el personal la verá al abrir tus cotizaciones y pedidos.'
            : `Te ${missing === 1 ? 'falta' : 'faltan'} ${missing} ${missing === 1 ? 'pedido entregado' : 'pedidos entregados'} para ser cliente recurrente.`
        }</p>
        <div class="vip-progress" role="progressbar" aria-valuemin="0" aria-valuemax="${threshold}" aria-valuenow="${Math.min(delivered, threshold)}">
          <span style="width: ${percent}%"></span>
        </div>
        <p class="hint">${delivered} de ${threshold} pedidos entregados · ${quotes.length} ${quotes.length === 1 ? 'cotización enviada' : 'cotizaciones enviadas'}</p>
      </div>

      <section class="account-section" id="cuenta-datos">
        <h2>Mis datos</h2>
        <div class="panel account-data-panel">
          <form id="profile-form" class="form-grid">
            <div class="field-row cols-3">
              <div class="field">
                <label for="profile-name">Nombre completo</label>
                <input class="input" id="profile-name" name="name" maxlength="80" value="${esc(account.name)}">
              </div>
              <div class="field">
                <label for="profile-email">Correo electrónico</label>
                <input class="input is-readonly" id="profile-email" value="${esc(account.email)}" readonly>
              </div>
              <div class="field">
                <label for="profile-phone">WhatsApp</label>
                <input class="input is-readonly" id="profile-phone" value="${esc(phoneDisplay(account.phone))}" readonly>
              </div>
            </div>
            <div class="field">
              <label for="profile-address">Dirección de entrega</label>
              <input class="input" id="profile-address" name="address" maxlength="250" autocomplete="street-address"
                value="${esc(account.address || '')}" placeholder="Ej. Av. Los Maestros 123, Ica">
              <span class="hint">La usaremos como dirección por defecto cuando tu cotización se convierta en pedido.</span>
            </div>
            <div class="form-error" id="profile-error" role="alert"></div>
            <div class="account-profile-actions">
              <button type="submit" class="btn btn-ink" id="profile-save">${icon('save')} Guardar datos</button>
            </div>
          </form>
        </div>
      </section>

      <section class="account-section">
        <h2>Mis cotizaciones</h2>
        <div class="panel">
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr><th>Código</th><th>Mueble</th><th>Estado</th><th class="num">Precio</th></tr>
              </thead>
              <tbody>${quotesHtml}</tbody>
            </table>
          </div>
        </div>
      </section>

      <section class="account-section">
        <h2>Mis pedidos</h2>
        <div class="panel">
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr><th>Código</th><th>Pedido</th><th>Estado</th><th class="num">Total</th></tr>
              </thead>
              <tbody>${ordersHtml}</tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
    ${publicFooter()}`;

  document.getElementById('account-logout').addEventListener('click', async () => {
    try {
      await api.post('/api/client/logout');
    } catch {
      /* la sesión pudo haber expirado */
    }
    window.dispatchEvent(new Event('msc:account-changed'));
  });

  const profileForm = document.getElementById('profile-form');
  profileForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const errorBox = document.getElementById('profile-error');
    const button = document.getElementById('profile-save');
    errorBox.classList.remove('is-visible');
    button.disabled = true;
    try {
      const result = await api.patch('/api/client/profile', {
        name: profileForm.elements.name.value.trim(),
        address: profileForm.elements.address.value.trim()
      });
      const updated = result.account;
      document.getElementById('account-greeting').textContent = `Hola, ${updated.name.split(' ')[0]}`;
      profileForm.elements.name.value = updated.name;
      profileForm.elements.address.value = updated.address || '';
      toast('Tus datos se guardaron.');
    } catch (error) {
      errorBox.textContent = error.message;
      errorBox.classList.add('is-visible');
    } finally {
      button.disabled = false;
    }
  });

  window.scrollTo({ top: 0 });
  if (sessionStorage.getItem('msc_account_section') === 'datos') {
    sessionStorage.removeItem('msc_account_section');
    document.getElementById('cuenta-datos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

export async function renderAccount(app) {
  document.title = 'Mi cuenta · Muebles Santa Cecilia';
  app.innerHTML = `${publicHeader()}<main class="container account-page">${loadingBlock('Cargando tu cuenta…')}</main>${publicFooter()}`;

  let session = null;
  try {
    session = await api.get('/api/client/me');
  } catch (error) {
    if (error.status !== 401) {
      app.innerHTML = `${publicHeader()}<main class="container account-page">${errorBlock(error.message)}</main>${publicFooter()}`;
      return;
    }
  }

  if (!session) {
    renderAuth(app);
    return;
  }

  let dashboard;
  try {
    dashboard = await api.get('/api/client/dashboard');
  } catch (error) {
    app.innerHTML = `${publicHeader()}<main class="container account-page">${errorBlock(error.message)}</main>${publicFooter()}`;
    return;
  }

  renderDashboard(app, dashboard.account, session.vipThreshold, dashboard.quotes, dashboard.orders);
}