import { esc, statusBadge, initials } from './utils.js';
import { api } from './api.js';

const ICONS = {
  sofa: '<path d="M4 12V9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3"/><path d="M2 12h20v6a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-1H6v1a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/><path d="M7 7V5M17 7V5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  package: '<path d="m21 8-9-5-9 5 9 5z"/><path d="m3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
  fileText: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/>',
  message: '<path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.4 8.9 8.9 0 0 1-3.6-.8L3 21l1.9-5a8.4 8.4 0 0 1-1-4 8.5 8.5 0 0 1 8.6-8.4 8.4 8.4 0 0 1 8.5 8.4z"/>',
  external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6M10 14 21 3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.1z"/>',
  tag: '<path d="m20.6 13.4-7.2 7.2a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><path d="M7 7h.01"/>',
  truck: '<path d="M1 3h15v13H1zM16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2"/><circle cx="18.5" cy="18.5" r="2"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  mapPin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>'
};

export function icon(name, className = 'icon') {
  const path = ICONS[name] || ICONS.info;
  return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

const FALLBACK_SVG = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">',
  '<rect width="800" height="600" fill="#efe8dc"/>',
  '<g fill="none" stroke="#cbb89b" stroke-width="6" stroke-linecap="round">',
  '<path d="M230 330v-60a26 26 0 0 1 26-26h288a26 26 0 0 1 26 26v60"/>',
  '<path d="M190 330h420v100a12 12 0 0 1-12 12h-26a12 12 0 0 1-12-12v-24H240v24a12 12 0 0 1-12 12h-26a12 12 0 0 1-12-12z"/>',
  '<path d="M270 244v-30M530 244v-30"/>',
  '</g>',
  '<text x="400" y="500" text-anchor="middle" font-family="Georgia, serif" font-size="26" fill="#a4937c">Muebles Santa Cecilia</text>',
  '</svg>'
].join('');

export const FALLBACK_IMG = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(FALLBACK_SVG)}`;

export function imgTag(src, alt, className = '', extra = '') {
  const safeSrc = src ? esc(src) : FALLBACK_IMG;
  return `<img src="${safeSrc}" alt="${esc(alt)}" class="${className}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" ${extra}>`;
}

export function brand({ href = '#/', subtitle = 'Ica · Perú' } = {}) {
  return `<a class="brand" href="${href}">
    <span class="brand-mark">${icon('sofa')}</span>
    <span>
      <span class="brand-name">Muebles Santa Cecilia</span>
      <span class="brand-sub">${esc(subtitle)}</span>
    </span>
  </a>`;
}

export function publicHeader() {
  return `<header class="site-header">
    <div class="container site-header__inner">
      ${brand()}
      <nav class="site-nav" aria-label="Principal">
        <a href="#/">Catálogo</a>
        <a href="#/cotizar">Mueble a medida</a>
        <a href="#/" data-scroll="pasos">Cómo funciona</a>
      </nav>
      <div class="header-actions">
        <div class="account-slot" data-account-slot>${guestAccountEntry()}</div>
        <a class="btn btn-primary btn-sm" href="#/cotizar">Cotizar ahora</a>
        <a class="header-staff" href="#/empleado/login" title="Acceso para personal de la tienda">
          ${icon('users')}<span>Personal</span>
        </a>
      </div>
    </div>
  </header>`;
}

function guestAccountEntry() {
  return `<a class="account-entry" href="#/cuenta">
    ${icon('user')}<span>Ingresar a mi cuenta</span>
  </a>`;
}

function accountPill(account) {
  const firstName = account.name.split(/\s+/)[0];
  return `<div class="account-menu">
    <button type="button" class="account-pill${account.isVip ? ' is-vip' : ''}" data-account-toggle
      aria-expanded="false" aria-haspopup="true">
      <span class="account-avatar">${esc(initials(account.name))}</span>
      <span class="account-pill-text">
        <strong>${esc(firstName)}</strong>
        <small>${account.isVip ? 'Cliente recurrente' : 'Mi cuenta'}</small>
      </span>
      ${icon('chevronDown', 'icon icon-sm')}
    </button>
    <div class="account-dropdown" data-account-dropdown hidden>
      <div class="account-dd-head">
        <strong>${esc(account.name)}</strong>
        <span>${esc(account.email)}</span>
      </div>
      <a href="#/cuenta">${icon('user')} Mi cuenta</a>
      <a href="#/cuenta" data-account-datos>${icon('mapPin')} Mis datos y dirección</a>
      <button type="button" data-client-logout>${icon('logout')} Cerrar sesión</button>
    </div>
  </div>`;
}

let accountPromise;
let accountCache = null;

export function resetAccountNav() {
  accountPromise = undefined;
  accountCache = null;
}

function loadAccount() {
  if (!accountPromise) {
    accountPromise = api
      .get('/api/client/me')
      .then((data) => data.account)
      .catch(() => null);
  }
  return accountPromise;
}

export async function hydrateAccountNav() {
  const slots = document.querySelectorAll('[data-account-slot]');
  if (!slots.length) return;
  const account = accountCache || (await loadAccount());
  accountCache = account;
  slots.forEach((slot) => {
    slot.innerHTML = account ? accountPill(account) : guestAccountEntry();
  });
}

function closeAccountDropdowns() {
  document.querySelectorAll('[data-account-dropdown]').forEach((dropdown) => {
    dropdown.hidden = true;
  });
  document.querySelectorAll('[data-account-toggle]').forEach((toggle) => {
    toggle.setAttribute('aria-expanded', 'false');
  });
}

document.addEventListener('click', (event) => {
  const toggle = event.target.closest('[data-account-toggle]');
  if (toggle) {
    const dropdown = toggle.closest('.account-menu')?.querySelector('[data-account-dropdown]');
    const willOpen = Boolean(dropdown?.hidden);
    closeAccountDropdowns();
    if (dropdown && willOpen) {
      dropdown.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
    }
    return;
  }
  if (!event.target.closest('.account-menu')) closeAccountDropdowns();
});

document.addEventListener('click', (event) => {
  const link = event.target.closest('[data-account-datos]');
  if (!link) return;
  event.preventDefault();
  closeAccountDropdowns();
  if (location.hash === '#/cuenta') {
    document.getElementById('cuenta-datos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else {
    sessionStorage.setItem('msc_account_section', 'datos');
    location.hash = '#/cuenta';
  }
});

document.addEventListener('click', async (event) => {
  const logout = event.target.closest('[data-client-logout]');
  if (!logout) return;
  event.preventDefault();
  logout.disabled = true;
  try {
    await api.post('/api/client/logout');
  } catch {
    /* la sesión pudo haber expirado */
  }
  resetAccountNav();
  closeAccountDropdowns();
  window.dispatchEvent(new Event('msc:account-changed'));
});

export function publicFooter() {
  return `<footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          ${brand({ subtitle: 'Muebles para el hogar' })}
          <p class="footer-about">Diseñamos y fabricamos muebles funcionales en Ica. Ahora puedes explorar el catálogo, personalizar tu mueble y recibir la cotización por WhatsApp.</p>
        </div>
        <div>
          <p class="footer-title">Tienda</p>
          <ul class="footer-list">
            <li><a href="#/">Catálogo de muebles</a></li>
            <li><a href="#/cotizar">Cotizar a medida</a></li>
            <li><a href="#/cuenta">Mi cuenta</a></li>
            <li><a href="#/empleado/login">Área de personal</a></li>
          </ul>
        </div>
        <div>
          <p class="footer-title">Atención</p>
          <ul class="footer-list">
            <li>Ica, Perú</li>
            <li>Tienda física y canal digital</li>
            <li>Cotizaciones por WhatsApp</li>
            <li>Lunes a sábado, horario de tienda</li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${new Date().getFullYear()} Muebles Santa Cecilia. Todos los derechos reservados.</span>
        <span>Proyecto de transformación digital · Ica, Perú</span>
      </div>
    </div>
  </footer>`;
}

export function stepsSection() {
  return `<section class="steps-section" id="pasos">
    <div class="container">
      <div class="section-head">
        <div>
          <span class="eyebrow">Así de simple</span>
          <h2>De la idea al mueble en tres pasos</h2>
        </div>
        <p>Ya no necesitas acercarte a la tienda para saber cuánto costaría tu mueble. Hazlo desde tu celular.</p>
      </div>
      <div class="steps-grid">
        <article class="step-card">
          <span class="step-num">1</span>
          <h3>Elige tu mueble</h3>
          <p>Explora el catálogo y revisa las medidas, materiales y acabados de cada modelo. También puedes partir de cero.</p>
        </article>
        <article class="step-card">
          <span class="step-num">2</span>
          <h3>Personalízalo</h3>
          <p>Ajusta medidas, material y color. Si tienes una foto, boceto o referencia, adjúntala a tu solicitud.</p>
        </article>
        <article class="step-card">
          <span class="step-num">3</span>
          <h3>Recibe tu cotización</h3>
          <p>Un asesor revisa tu solicitud y te envía el precio final por WhatsApp al número que indicaste.</p>
        </article>
      </div>
    </div>
  </section>`;
}

export function loadingBlock(message = 'Cargando…') {
  return `<div class="loading-block"><span class="spinner" aria-hidden="true"></span><span>${esc(message)}</span></div>`;
}

export function errorBlock(message) {
  return `<div class="inline-error">${esc(message)}</div>`;
}

export function emptyState(title, message, action = '') {
  return `<div class="empty-row"><strong>${esc(title)}</strong>${esc(message)}${action}</div>`;
}

export function statCard(label, value, hint = '') {
  return `<div class="stat-card"><span>${esc(label)}</span><strong>${esc(value)}</strong>${hint ? `<small>${esc(hint)}</small>` : ''}</div>`;
}

export function toast(message, type = 'success') {
  const root = document.getElementById('toast-root');
  const element = document.createElement('div');
  element.className = `toast${type === 'error' ? ' is-error' : ''}`;
  element.innerHTML = `${icon(type === 'error' ? 'alert' : 'checkCircle')}<span>${esc(message)}</span>`;
  root.appendChild(element);
  setTimeout(() => {
    element.style.transition = 'opacity .3s ease';
    element.style.opacity = '0';
    setTimeout(() => element.remove(), 320);
  }, 4200);
}

export function openModal({ title, body, footer = '', size = '', onMount, onClose }) {
  const root = document.getElementById('overlay-root');
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `<div class="modal ${size}" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1">
    <div class="modal-head">
      <h2>${esc(title)}</h2>
      <button class="modal-close" type="button" aria-label="Cerrar">${icon('x')}</button>
    </div>
    <div class="modal-body">${body}</div>
    ${footer ? `<div class="modal-foot">${footer}</div>` : ''}
  </div>`;

  const modal = overlay.querySelector('.modal');
  root.appendChild(overlay);
  modal.focus({ preventScroll: true });

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    overlay.remove();
    document.removeEventListener('keydown', onKey);
    if (onClose) onClose();
  };
  const onKey = (event) => {
    if (event.key === 'Escape') close();
  };
  document.addEventListener('keydown', onKey);
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) close();
  });
  overlay.querySelector('.modal-close').addEventListener('click', close);
  if (onMount) onMount(modal, close);

  return { close, modal };
}

export function confirmDialog({
  title = 'Confirmar acción',
  message,
  confirmLabel = 'Confirmar',
  danger = false
}) {
  return new Promise((resolve) => {
    let decided = false;
    openModal({
      title,
      body: `<p style="font-size:14px; color:var(--ink-soft); line-height:1.7">${esc(message)}</p>`,
      footer: `<button type="button" class="btn btn-outline" data-cancel>Cancelar</button>
               <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-ok>${esc(confirmLabel)}</button>`,
      onClose: () => {
        if (!decided) resolve(false);
      },
      onMount(modal, close) {
        modal.querySelector('[data-cancel]').addEventListener('click', () => {
          decided = true;
          resolve(false);
          close();
        });
        modal.querySelector('[data-ok]').addEventListener('click', () => {
          decided = true;
          resolve(true);
          close();
        });
      }
    });
  });
}

export function showWhatsAppResult({ title = 'Mensaje de WhatsApp', message, whatsapp }) {
  const delivered = whatsapp?.mode === 'cloud' && whatsapp?.status === 'enviado';
  const url = whatsapp?.url;
  const body = `<div class="wa-box">
    <p class="hint">${
      delivered
        ? 'El mensaje se envió automáticamente mediante la API de WhatsApp Business.'
        : 'Revisa el mensaje y envíalo desde WhatsApp. Se abrirá el chat con el número del cliente con el texto listo.'
    }</p>
    <div class="wa-message">${esc(message)}</div>
    ${whatsapp?.error ? errorBlock(whatsapp.error) : ''}
    <div class="wa-note">${icon('info')}<span>${
      delivered
        ? 'El envío quedó registrado. Si el cliente no responde en 24 horas, la API de WhatsApp puede exigir una plantilla aprobada.'
        : 'El enlace abre WhatsApp Web o la aplicación móvil. Mantén este panel abierto para seguir gestionando la solicitud.'
    }</span></div>
  </div>`;
  const footer = `${url ? `<button type="button" class="btn btn-outline" data-close>Cerrar</button>
      <a class="btn btn-primary" href="${esc(url)}" target="_blank" rel="noopener" data-wa-link>${icon('message')} Abrir WhatsApp</a>`
    : '<button type="button" class="btn btn-primary" data-close>Cerrar</button>'}`;

  openModal({
    title,
    body,
    footer,
    onMount(modal, close) {
      modal.querySelector('[data-close]')?.addEventListener('click', close);
      modal.querySelector('[data-wa-link]')?.addEventListener('click', () => setTimeout(close, 250));
    }
  });
}

export function imageModal(src) {
  openModal({
    title: 'Imagen de referencia',
    size: 'modal-lg',
    body: `<img class="modal-image" src="${esc(src)}" alt="Imagen de referencia enviada por el cliente">`
  });
}

export { statusBadge };
