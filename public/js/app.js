import { renderCatalog, renderProduct, renderQuote } from './views/public.js';
import { renderAccount } from './views/account.js';
import {
  getSession,
  renderLogin,
  renderQuotes,
  renderQuoteDetail,
  renderProducts,
  renderOrders,
  renderOrderDetail,
  renderClients,
  renderClientDetail,
  renderUsers
} from './views/admin.js';
import { publicHeader, publicFooter, icon, hydrateAccountNav, resetAccountNav } from './components.js';
import { esc } from './utils.js';

const app = document.getElementById('app');

const routes = [
  { pattern: /^\/$/, run: () => renderCatalog(app) },
  { pattern: /^\/producto\/(\d+)$/, run: (match) => renderProduct(app, match[1]) },
  { pattern: /^\/cotizar\/?$/, run: () => renderQuote(app) },
  { pattern: /^\/cotizar\/(\d+)$/, run: (match) => renderQuote(app, match[1]) },
  { pattern: /^\/cuenta$/, run: () => renderAccount(app) },
  { pattern: /^\/empleado\/login$/, run: () => renderLogin(app) },
  { pattern: /^\/empleado\/?$/, admin: true, redirect: '#/empleado/cotizaciones' },
  { pattern: /^\/empleado\/cotizaciones$/, admin: true, run: () => renderQuotes(app) },
  { pattern: /^\/empleado\/cotizaciones\/(\d+)$/, admin: true, run: (match) => renderQuoteDetail(app, match[1]) },
  { pattern: /^\/empleado\/productos$/, admin: true, run: () => renderProducts(app) },
  { pattern: /^\/empleado\/pedidos$/, admin: true, run: () => renderOrders(app) },
  { pattern: /^\/empleado\/pedidos\/(\d+)$/, admin: true, run: (match) => renderOrderDetail(app, match[1]) },
  { pattern: /^\/empleado\/clientes$/, admin: true, run: () => renderClients(app) },
  { pattern: /^\/empleado\/clientes\/(\d+)$/, admin: true, run: (match) => renderClientDetail(app, match[1]) },
  { pattern: /^\/empleado\/usuarios$/, admin: true, role: 'admin', run: () => renderUsers(app) }
];

function currentPath() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const clean = raw.split('?')[0];
  return clean.length > 1 ? clean.replace(/\/+$/, '') : clean;
}

let navigationToken = 0;

function notFound() {
  document.title = 'Página no encontrada · Muebles Santa Cecilia';
  app.innerHTML = `${publicHeader()}
    <main class="container quote-page">
      <div class="success-card">
        <div class="success-icon" style="background: var(--accent-soft); color: var(--accent-strong)">${icon('search')}</div>
        <h1>No encontramos esta página</h1>
        <p class="muted" style="margin-top: 8px">El enlace puede haber cambiado. Vuelve al catálogo para seguir explorando.</p>
        <div class="success-actions"><a class="btn btn-primary" href="#/">Ir al catálogo</a></div>
      </div>
    </main>${publicFooter()}`;
}

function fatalError(error) {
  document.title = 'Error · Muebles Santa Cecilia';
  app.innerHTML = `${publicHeader()}
    <main class="container quote-page">
      <div class="success-card">
        <div class="success-icon" style="background: var(--danger-soft); color: var(--danger)">${icon('alert')}</div>
        <h1>Algo salió mal</h1>
        <p class="muted" style="margin-top: 8px">${esc(error?.message || 'Error inesperado.')}</p>
        <div class="success-actions">
          <button type="button" class="btn btn-primary" id="retry">Reintentar</button>
          <a class="btn btn-outline" href="#/">Volver al inicio</a>
        </div>
      </div>
    </main>${publicFooter()}`;
  document.getElementById('retry').addEventListener('click', () => router());
}

async function router() {
  const path = currentPath();
  const token = ++navigationToken;
  const route = routes.find((candidate) => candidate.pattern.test(path));

  window.scrollTo({ top: 0, behavior: 'instant' });

  if (!route) {
    notFound();
    return;
  }
  if (route.redirect) {
    location.replace(route.redirect);
    return;
  }

  const match = path.match(route.pattern);

  if (route.admin) {
    const employee = await getSession();
    if (token !== navigationToken) return;
    if (!employee) {
      sessionStorage.setItem('msc_redirect', `#${path}`);
      location.hash = '#/empleado/login';
      return;
    }
    if (route.role && employee.role !== route.role) {
      location.replace(employee.role === 'logistica' ? '#/empleado/pedidos' : '#/empleado/cotizaciones');
      return;
    }
  }

  try {
    await route.run(match);
    if (token !== navigationToken) return;
    hydrateAccountNav();
  } catch (error) {
    if (token !== navigationToken) return;
    console.error(error);
    fatalError(error);
  }
}

window.addEventListener('msc:account-changed', () => {
  resetAccountNav();
  router();
});

document.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-scroll]');
  if (!trigger) return;
  event.preventDefault();
  const targetId = trigger.dataset.scroll;
  const scroll = () => {
    const target = document.getElementById(targetId);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  if (document.getElementById(targetId)) {
    scroll();
  } else if (currentPath() !== '/') {
    location.hash = '#/';
    setTimeout(scroll, 420);
  }
});

window.addEventListener('hashchange', router);
router();
