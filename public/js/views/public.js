import { api } from '../api.js';
import { esc, money, dims, debounce, quantityLabel, phoneDisplay } from '../utils.js';
import {
  publicHeader,
  publicFooter,
  stepsSection,
  icon,
  imgTag,
  loadingBlock,
  errorBlock
} from '../components.js';

const MATERIALS = [
  'Madera tornillo',
  'Madera de cedro',
  'Pino',
  'MDF enchapado en roble',
  'Melamina 18 mm',
  'Tela lino',
  'Cuero sintético',
  'Vidrio templado',
  'Acero'
];

const COLORS = [
  'Natural',
  'Nogal',
  'Wengue',
  'Blanco mate',
  'Gris grafito',
  'Arena',
  'Camel',
  'Verde oliva',
  'Negro'
];

function productCard(product) {
  const stock =
    product.stock > 0
      ? `<span class="badge badge-stock">${product.stock} disponibles</span>`
      : '<span class="badge badge-stock is-out">Por encargo</span>';
  return `<article class="product-card">
    <a class="card-media" href="#/producto/${product.id}" aria-label="Ver ${esc(product.name)}">
      ${imgTag(product.imagePath, product.name)}
      ${stock}
    </a>
    <div class="card-body">
      <span class="card-cat">${esc(product.category)}</span>
      <h3><a href="#/producto/${product.id}">${esc(product.name)}</a></h3>
      <p class="card-specs">${esc(product.material || 'Material a elección')} · ${esc(dims(product))}</p>
      <div class="card-foot">
        <span class="price">${money(product.priceCents)} <small>base</small></span>
        <a class="btn btn-ghost btn-sm" href="#/cotizar/${product.id}">Personalizar ${icon('arrowRight')}</a>
      </div>
    </div>
  </article>`;
}

function hero() {
  return `<section class="hero">
    <div class="container hero-grid">
      <div class="hero-copy">
        <span class="eyebrow">Mueblería en Ica · Perú</span>
        <h1>Muebles que se <em>adaptan</em> a tu espacio</h1>
        <p class="hero-lead">
          Explora el catálogo, ajusta medidas, material y color, y recibe tu cotización por WhatsApp.
          La atención en tienda sigue siendo parte de la experiencia.
        </p>
        <div class="hero-actions">
          <button type="button" class="btn btn-primary btn-lg" data-scroll="catalogo">
            Ver catálogo ${icon('arrowRight')}
          </button>
          <a class="btn btn-outline btn-lg" href="#/cotizar">Cotizar un mueble a medida</a>
        </div>
        <div class="hero-stats">
          <div class="hero-stat"><strong>Personalizado</strong><span>Medidas, material y color</span></div>
          <div class="hero-stat"><strong>4 horas</strong><span>Meta de respuesta</span></div>
          <div class="hero-stat"><strong>Ica</strong><span>Diseño y fabricación local</span></div>
        </div>
      </div>
      <div class="hero-media">
        <div class="hero-frame">
          ${imgTag('/img/hero.png', 'Sala amoblada por Muebles Santa Cecilia')}
        </div>
        <div class="hero-card">
          <span class="hero-card-icon">${icon('checkCircle')}</span>
          <div>
            <strong>Cotización a tu medida</strong>
            <span>Llega directo a tu WhatsApp</span>
          </div>
        </div>
      </div>
    </div>
  </section>`;
}

export async function renderCatalog(app) {
  document.title = 'Muebles Santa Cecilia · Catálogo de muebles en Ica';
  const state = { search: '', category: '' };

  app.innerHTML = `${publicHeader()}
    <main>
      ${hero()}
      <section class="catalog-band" id="catalogo">
        <div class="container">
          <div class="section-head">
            <div>
              <span class="eyebrow">Catálogo</span>
              <h2>Encuentra el mueble ideal</h2>
            </div>
            <p>Precios base en soles. Cada mueble puede personalizarse antes de cotizar.</p>
          </div>
          <div class="catalog-toolbar">
            <div class="search-box">
              ${icon('search')}
              <input type="search" id="catalog-search" placeholder="Buscar por nombre, material o categoría" autocomplete="off" aria-label="Buscar muebles">
            </div>
            <div class="chips" id="catalog-chips" role="group" aria-label="Filtrar por categoría"></div>
          </div>
          <p class="result-count" id="result-count"></p>
          <div class="product-grid" id="product-grid">
            <div class="loading-block" style="grid-column: 1 / -1">
              <span class="spinner" aria-hidden="true"></span><span>Cargando catálogo…</span>
            </div>
          </div>
        </div>
      </section>
      ${stepsSection()}
    </main>
    ${publicFooter()}`;

  const grid = document.getElementById('product-grid');
  const chips = document.getElementById('catalog-chips');
  const count = document.getElementById('result-count');
  const searchInput = document.getElementById('catalog-search');

  function renderChips(categories) {
    const options = [{ value: '', label: 'Todos' }, ...categories.map((category) => ({ value: category, label: category }))];
    chips.innerHTML = options
      .map(
        (option) =>
          `<button type="button" class="chip${state.category === option.value ? ' is-active' : ''}" data-category="${esc(option.value)}">${esc(option.label)}</button>`
      )
      .join('');
    chips.querySelectorAll('[data-category]').forEach((button) => {
      button.addEventListener('click', () => {
        state.category = button.dataset.category;
        load();
      });
    });
  }

  function renderGrid(products) {
    if (!products.length) {
      const suffix = state.search ? ` para “${state.search}”` : '';
      grid.innerHTML = `<div class="catalog-empty">
        <strong>No encontramos muebles${esc(suffix)}</strong>
        Prueba con otra búsqueda o solicita un mueble fabricado a tu medida.
        <div style="margin-top: 18px; display: flex; gap: 10px; justify-content: center; flex-wrap: wrap">
          <button type="button" class="btn btn-outline btn-sm" id="reset-filters">Ver todo el catálogo</button>
          <a class="btn btn-primary btn-sm" href="#/cotizar">Cotizar a medida</a>
        </div>
      </div>`;
      document.getElementById('reset-filters').addEventListener('click', () => {
        state.search = '';
        state.category = '';
        searchInput.value = '';
        load();
      });
      return;
    }
    grid.innerHTML = products.map(productCard).join('');
  }

  async function load() {
    const params = new URLSearchParams();
    if (state.search) params.set('search', state.search);
    if (state.category) params.set('category', state.category);
    try {
      const data = await api.get(`/api/catalog?${params.toString()}`);
      renderChips(data.categories);
      renderGrid(data.products);
      const parts = [`${data.products.length} ${data.products.length === 1 ? 'mueble' : 'muebles'}`];
      if (state.category) parts.push(`en ${state.category}`);
      if (state.search) parts.push(`para “${state.search}”`);
      count.textContent = `${parts.join(' ')}. Elige uno para personalizarlo.`;
    } catch (error) {
      count.textContent = '';
      grid.innerHTML = `<div style="grid-column: 1 / -1">${errorBlock(error.message)}</div>`;
    }
  }

  searchInput.addEventListener(
    'input',
    debounce(() => {
      state.search = searchInput.value.trim();
      load();
    }, 280)
  );

  await load();
}

export async function renderProduct(app, productId) {
  app.innerHTML = `${publicHeader()}<main class="container product-page">${loadingBlock('Cargando mueble…')}</main>${publicFooter()}`;

  let product;
  try {
    const data = await api.get(`/api/catalog/${productId}`);
    product = data.product;
  } catch (error) {
    app.innerHTML = `${publicHeader()}
      <main class="container product-page">
        ${errorBlock(error.message)}
        <p style="margin-top: 20px"><a class="btn btn-outline" href="#/">${icon('arrowLeft')} Volver al catálogo</a></p>
      </main>${publicFooter()}`;
    return;
  }

  document.title = `${product.name} · Muebles Santa Cecilia`;

  app.innerHTML = `${publicHeader()}
    <main class="container product-page">
      <nav class="breadcrumb" aria-label="Ruta">
        <a href="#/">Catálogo</a><span class="sep">/</span>
        <span>${esc(product.category)}</span><span class="sep">/</span>
        <span>${esc(product.name)}</span>
      </nav>
      <div class="product-detail">
        <div class="product-detail__media">
          ${imgTag(product.imagePath, product.name)}
        </div>
        <div class="product-detail__info">
          <span class="eyebrow">${esc(product.category)}</span>
          <div class="product-title-row">
            <h1>${esc(product.name)}</h1>
            ${
              product.stock > 0
                ? `<span class="badge badge-stock" style="box-shadow: none; border: 1px solid var(--line)">${product.stock} disponibles</span>`
                : '<span class="badge badge-stock is-out" style="box-shadow: none; border: 1px solid var(--line)">Por encargo</span>'
            }
          </div>
          <div class="product-price">${money(product.priceCents)} <small>precio base</small></div>
          <p class="product-description">${esc(product.description || '')}</p>
          <div class="spec-grid">
            <div class="spec-item"><span>Material</span><strong>${esc(product.material || 'A elección')}</strong></div>
            <div class="spec-item"><span>Acabado</span><strong>${esc(product.color || 'A elección')}</strong></div>
            <div class="spec-item"><span>Medidas (ancho × alto × prof.)</span><strong>${esc(dims(product))}</strong></div>
            <div class="spec-item"><span>Código</span><strong>${esc(product.sku || `MSC-${product.id}`)}</strong></div>
          </div>
          <div class="product-cta">
            <h3 style="font-size: 21px">Personaliza este mueble</h3>
            <p>Ajusta las medidas, el material o el color del modelo. Si tienes una foto o boceto de referencia, puedes adjuntarlo a tu solicitud.</p>
            <a class="btn btn-primary btn-lg" href="#/cotizar/${product.id}">${icon('edit')} Cotizar este mueble</a>
            <p class="product-cta-link">¿Buscas algo distinto? <a href="#/cotizar">Solicita un mueble a medida</a></p>
          </div>
          <div class="product-note">
            ${icon('shield')}
            <span>Cotización sin compromiso. Un asesor revisará tu solicitud y te responderá por WhatsApp en horario de atención.</span>
          </div>
        </div>
      </div>
    </main>
    ${stepsSection()}
    ${publicFooter()}`;

  window.scrollTo({ top: 0 });
}

function dataLists() {
  return `<datalist id="materials-list">${MATERIALS.map((value) => `<option value="${esc(value)}"></option>`).join('')}</datalist>
    <datalist id="colors-list">${COLORS.map((value) => `<option value="${esc(value)}"></option>`).join('')}</datalist>`;
}

function quoteForm(product, account) {
  const initialTitle = product ? `${product.name} (personalizado)` : '';
  const locked = account ? ' readonly' : '';
  return `<form class="form-card" id="quote-form" novalidate>
    <div class="form-section">
      <div class="form-section-head">
        <span class="num">1</span>
        <div><h2>Tus datos</h2><p>Así podremos enviarte la cotización.</p></div>
      </div>
      ${
        account
          ? `<div class="account-banner">
              ${icon('user')}
              <div>
                <strong>Solicitud con tu cuenta</strong>
                <span>Quedará guardada en tu historial y contará para tus pedidos entregados. <a href="#/cuenta">Ver mi cuenta</a></span>
              </div>
            </div>`
          : ''
      }
      <div class="field-row">
        <div class="field">
          <label for="clientName">Nombre completo <span class="req">*</span></label>
          <input class="input" id="clientName" name="clientName" maxlength="80" autocomplete="name" placeholder="Ej. María López" value="${esc(account?.name || '')}"${locked} required>
        </div>
        <div class="field">
          <label for="phone">WhatsApp <span class="req">*</span></label>
          <input class="input" id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="987 654 321" value="${account ? esc(phoneDisplay(account.phone)) : ''}"${locked} required>
          <span class="hint">${account ? 'Número registrado en tu cuenta.' : '9 dígitos, con o sin código de país.'}</span>
        </div>
      </div>
      <div class="field">
        <label for="email">Correo electrónico (opcional)</label>
        <input class="input" id="email" name="email" type="email" autocomplete="email" placeholder="tucorreo@ejemplo.com" value="${esc(account?.email || '')}"${locked}>
      </div>
    </div>

    <div class="form-divider"></div>

    <div class="form-section">
      <div class="form-section-head">
        <span class="num">2</span>
        <div><h2>El mueble que imaginas</h2><p>Ajusta las características del modelo o descríbelo desde cero.</p></div>
      </div>

      ${
        product
          ? `<input type="hidden" name="sourceProductId" value="${product.id}">
             <div class="reference-thumb" style="cursor: default">
               ${imgTag(product.imagePath, product.name)}
               <div>
                 <span class="card-cat">Producto base</span>
                 <strong>${esc(product.name)}</strong>
                 <span>${money(product.priceCents)} · ${esc(dims(product))}</span>
               </div>
             </div>`
          : ''
      }

      <div class="field">
        <label for="title">Nombre del mueble</label>
        <input class="input" id="title" name="title" maxlength="120" value="${esc(initialTitle)}" placeholder="Ej. Ropero a medida para dormitorio">
      </div>

      <div class="field">
        <label for="description">¿Cómo lo necesitas? <span class="req">*</span></label>
        <textarea class="textarea" id="description" name="description" maxlength="1200" required
          placeholder="Cuéntanos el uso que le darás, el estilo que buscas, el espacio disponible y cualquier detalle importante…"></textarea>
        <span class="hint">Mínimo 10 caracteres. Si tienes una referencia, adjúntala más abajo.</span>
      </div>

      <div class="field-row cols-3">
        <div class="field">
          <label for="widthCm">Ancho</label>
          <div class="input-suffix">
            <input class="input" id="widthCm" name="widthCm" type="number" min="10" max="1000" step="1" placeholder="200" value="${product?.widthCm ?? ''}">
            <span>cm</span>
          </div>
        </div>
        <div class="field">
          <label for="heightCm">Alto</label>
          <div class="input-suffix">
            <input class="input" id="heightCm" name="heightCm" type="number" min="10" max="1000" step="1" placeholder="90" value="${product?.heightCm ?? ''}">
            <span>cm</span>
          </div>
        </div>
        <div class="field">
          <label for="depthCm">Profundidad</label>
          <div class="input-suffix">
            <input class="input" id="depthCm" name="depthCm" type="number" min="10" max="1000" step="1" placeholder="85" value="${product?.depthCm ?? ''}">
            <span>cm</span>
          </div>
        </div>
      </div>

      <div class="field-row">
        <div class="field">
          <label for="material">Material</label>
          <input class="input" id="material" name="material" list="materials-list" maxlength="100" placeholder="Ej. Melamina 18 mm" value="${esc(product?.material || '')}">
        </div>
        <div class="field">
          <label for="color">Color o acabado</label>
          <input class="input" id="color" name="color" list="colors-list" maxlength="100" placeholder="Ej. Nogal" value="${esc(product?.color || '')}">
        </div>
        <div class="field">
          <label for="quantity">Cantidad</label>
          <input class="input" id="quantity" name="quantity" type="number" min="1" max="20" step="1" value="1">
        </div>
      </div>

      <div class="field">
        <label for="reference">Imagen, foto o boceto de referencia (opcional)</label>
        <div class="file-drop">
          ${icon('image')}
          <div>
            <strong>Adjunta una referencia visual</strong>
            <span>JPG, PNG o WEBP · hasta 6 MB</span>
          </div>
          <input type="file" id="reference" name="reference" accept="image/jpeg,image/png,image/webp">
        </div>
        <div class="file-preview hidden" id="file-preview">
          <img id="file-preview-img" alt="Vista previa de la referencia">
          <span id="file-name"></span>
          <button type="button" class="btn btn-ghost btn-sm" id="file-clear">Quitar</button>
        </div>
      </div>
    </div>

    ${dataLists()}

    <div class="form-divider"></div>

    <div class="form-error" id="quote-error" role="alert"></div>
    <div class="form-footer">
      <button class="btn btn-primary btn-lg" type="submit" id="quote-submit">${icon('message')} Enviar solicitud</button>
      <span class="hint">Sin compromiso de compra. Te contactaremos por WhatsApp al número indicado.</span>
    </div>
  </form>`;
}

function quoteSummary(product) {
  return `<aside class="summary-card" aria-label="Resumen de la solicitud">
    <div class="summary-media">${imgTag(product?.imagePath || '', product?.name || 'Mueble a medida')}</div>
    <div class="summary-body">
      <div>
        <span class="eyebrow">Resumen</span>
        <h3 id="sum-title">${esc(product?.name || 'Mueble a medida')}</h3>
      </div>
      ${
        product
          ? `<div class="summary-price">${money(product.priceCents)} <span>precio base referencial</span></div>`
          : '<div class="summary-note">Al ser un mueble a medida, el precio se calcula según el diseño, las medidas y los materiales.</div>'
      }
      <ul class="summary-list">
        <li><span>Medidas</span><strong id="sum-dims">${esc(dims(product || {}))}</strong></li>
        <li><span>Material</span><strong id="sum-material">${esc(product?.material || 'A elección')}</strong></li>
        <li><span>Acabado</span><strong id="sum-color">${esc(product?.color || 'A elección')}</strong></li>
        <li><span>Cantidad</span><strong id="sum-qty">1 unidad</strong></li>
      </ul>
      <div class="summary-note">El precio final depende de la personalización. Un asesor revisará tu solicitud y te enviará la cotización por WhatsApp.</div>
      <ul class="trust-list">
        <li>${icon('checkCircle')}<span>Puedes adjuntar una foto, boceto o referencia.</span></li>
        <li>${icon('clock')}<span>Revisamos las solicitudes en horario de atención.</span></li>
        <li>${icon('shield')}<span>Tu solicitud queda registrada con un código.</span></li>
      </ul>
    </div>
  </aside>`;
}

function showSuccess(app, { code, clientName, phone, title, dimsText, material, color, quantity, hasReference, hasAccount }) {
  document.title = 'Solicitud enviada · Muebles Santa Cecilia';
  app.innerHTML = `${publicHeader()}
    <main class="container quote-page">
      <div class="success-card">
        <div class="success-icon">${icon('checkCircle')}</div>
        <span class="eyebrow" style="justify-content: center">Solicitud enviada</span>
        <h1>Tu cotización está en camino</h1>
        <div class="success-code">${icon('fileText')} ${esc(code)}</div>
        <p style="color: var(--ink-soft)">
          Gracias, ${esc(clientName.split(' ')[0])}. Un asesor de Muebles Santa Cecilia revisará tu solicitud
          y te enviará la cotización por WhatsApp al ${esc(phoneDisplay(phone))}.
        </p>
        <ul class="success-summary">
          <li><span>Mueble</span><strong>${esc(title)}</strong></li>
          <li><span>Medidas</span><strong>${esc(dimsText)}</strong></li>
          <li><span>Material</span><strong>${esc(material || 'A elección')}</strong></li>
          <li><span>Acabado</span><strong>${esc(color || 'A elección')}</strong></li>
          <li><span>Cantidad</span><strong>${esc(quantityLabel(quantity))}</strong></li>
          <li><span>Referencia</span><strong>${hasReference ? 'Imagen adjunta' : 'Sin imagen'}</strong></li>
        </ul>
        <p class="hint">Guarda tu código <strong>${esc(code)}</strong> para cualquier consulta sobre esta solicitud.</p>
        ${hasAccount ? '<p class="hint">Sigue el estado de esta solicitud en <a href="#/cuenta">Mi cuenta</a>.</p>' : ''}
        <div class="success-actions">
          <a class="btn btn-primary" href="#/">Volver al catálogo</a>
          <a class="btn btn-outline" href="#/cotizar">Hacer otra solicitud</a>
          ${hasAccount ? '<a class="btn btn-outline" href="#/cuenta">Ver mi cuenta</a>' : ''}
        </div>
      </div>
    </main>
    ${publicFooter()}`;
  window.scrollTo({ top: 0 });
}

export async function renderQuote(app, productId) {
  document.title = 'Cotizar mueble · Muebles Santa Cecilia';
  let product = null;

  if (productId) {
    try {
      const data = await api.get(`/api/catalog/${productId}`);
      product = data.product;
    } catch {
      product = null;
    }
  }

  let account = null;
  try {
    account = (await api.get('/api/client/me')).account;
  } catch {
    account = null;
  }

  app.innerHTML = `${publicHeader()}
    <main class="container quote-page">
      <div class="quote-head">
        <span class="eyebrow">Cotización personalizada</span>
        <h1>Cuéntanos cómo quieres tu mueble</h1>
        <p>${
          product
            ? `Estás personalizando el <strong>${esc(product.name)}</strong>. Cambia las medidas, el material o el acabado según tu espacio.`
            : 'Puedes partir de un mueble del catálogo o describir un diseño propio. Adjunta una foto o boceto si tienes una referencia.'
        }</p>
      </div>
      <div class="quote-layout">
        ${quoteForm(product, account)}
        ${quoteSummary(product)}
      </div>
    </main>
    ${publicFooter()}`;

  const form = document.getElementById('quote-form');
  const errorBox = document.getElementById('quote-error');
  const submitButton = document.getElementById('quote-submit');
  const submitLabel = submitButton.innerHTML;
  const summaryTitle = document.getElementById('sum-title');
  const summaryDims = document.getElementById('sum-dims');
  const summaryMaterial = document.getElementById('sum-material');
  const summaryColor = document.getElementById('sum-color');
  const summaryQty = document.getElementById('sum-qty');
  const fileInput = document.getElementById('reference');
  const preview = document.getElementById('file-preview');
  const previewImage = document.getElementById('file-preview-img');
  const fileName = document.getElementById('file-name');
  let previewUrl = null;

  const numberOrNull = (value) => {
    if (value === '' || value === null || value === undefined) return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  };

  function updateSummary() {
    summaryTitle.textContent =
      form.elements.title.value.trim() || (product ? product.name : 'Mueble a medida');
    const measures = [form.widthCm.value, form.heightCm.value, form.depthCm.value];
    summaryDims.textContent = measures.every((value) => value === '')
      ? 'A medida'
      : dims({
          widthCm: numberOrNull(form.widthCm.value),
          heightCm: numberOrNull(form.heightCm.value),
          depthCm: numberOrNull(form.depthCm.value)
        });
    summaryMaterial.textContent = form.material.value.trim() || 'A elección';
    summaryColor.textContent = form.color.value.trim() || 'A elección';
    summaryQty.textContent = quantityLabel(Number(form.quantity.value) || 1);
  }

  form.addEventListener('input', updateSummary);
  updateSummary();

  fileInput.addEventListener('change', () => {
    const file = fileInput.files[0];
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    if (!file) {
      preview.classList.add('hidden');
      return;
    }
    previewUrl = URL.createObjectURL(file);
    previewImage.src = previewUrl;
    fileName.textContent = file.name;
    preview.classList.remove('hidden');
  });

  document.getElementById('file-clear').addEventListener('click', () => {
    fileInput.value = '';
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    preview.classList.add('hidden');
  });

  function showError(message) {
    errorBox.textContent = message;
    errorBox.classList.add('is-visible');
    errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorBox.classList.remove('is-visible');

    const clientName = form.clientName.value.trim();
    const phoneDigits = form.phone.value.replace(/\D/g, '');
    const description = form.description.value.trim();
    const file = fileInput.files[0];

    if (clientName.length < 3) return showError('Ingresa tu nombre completo.');
    if (!/^(51)?9\d{8}$/.test(phoneDigits)) {
      return showError('Ingresa un WhatsApp válido de 9 dígitos. Ejemplo: 987 654 321.');
    }
    if (description.length < 10) {
      return showError('Cuéntanos un poco más sobre el mueble que necesitas (mínimo 10 caracteres).');
    }
    if (file && file.size > 6 * 1024 * 1024) {
      return showError('La imagen supera los 6 MB. Intenta con una foto más liviana.');
    }

    submitButton.disabled = true;
    submitButton.textContent = 'Enviando solicitud…';

    try {
      const formData = new FormData(form);
      const result = await api.post('/api/quotes', formData);
      const measures = [form.widthCm.value, form.heightCm.value, form.depthCm.value];
      showSuccess(app, {
        code: result.quote.code,
        clientName,
        phone: phoneDigits,
        title: result.quote.title,
        dimsText: measures.every((value) => value === '')
          ? 'A medida'
          : dims({
              widthCm: numberOrNull(form.widthCm.value),
              heightCm: numberOrNull(form.heightCm.value),
              depthCm: numberOrNull(form.depthCm.value)
            }),
        material: form.material.value.trim(),
        color: form.color.value.trim(),
        quantity: Number(form.quantity.value) || 1,
        hasReference: Boolean(file),
        hasAccount: Boolean(account)
      });
    } catch (error) {
      showError(error.message);
      submitButton.disabled = false;
      submitButton.innerHTML = submitLabel;
    }
  });

  window.scrollTo({ top: 0 });
}
