export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const formatter = new Intl.NumberFormat('es-PE', {
  style: 'currency',
  currency: 'PEN',
  minimumFractionDigits: 2
});

export function money(cents) {
  if (cents === null || cents === undefined || Number.isNaN(Number(cents))) return '—';
  return formatter.format(Number(cents) / 100).replace(/\u00A0/g, ' ');
}

const dateTimeFormatter = new Intl.DateTimeFormat('es-PE', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'America/Lima'
});

const dateFormatter = new Intl.DateTimeFormat('es-PE', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC'
});

export function dateTime(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return dateTimeFormatter.format(date).replace(/\./g, '');
}

export function dateOnly(value) {
  if (!value) return '—';
  const dateOnlyValue = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(dateOnlyValue ? `${value}T12:00:00Z` : value);
  if (Number.isNaN(date.getTime())) return value;
  return dateFormatter.format(date).replace(/\./g, '');
}

export function dims({ widthCm, heightCm, depthCm } = {}) {
  const values = [widthCm, heightCm, depthCm];
  if (values.every((value) => value == null || value === '')) return 'A medida';
  return values
    .map((value) => (value == null || value === '' ? '—' : Number(value).toLocaleString('es-PE')))
    .join(' × ')
    .concat(' cm');
}

export function quantityLabel(quantity) {
  return `${quantity} ${Number(quantity) === 1 ? 'unidad' : 'unidades'}`;
}

export function initials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export const QUOTE_STATUS = {
  pendiente: 'Pendiente',
  en_revision: 'En revisión',
  cotizada: 'Cotizada',
  aceptada: 'Aceptada',
  rechazada: 'Rechazada'
};

export const ORDER_STATUS = {
  confirmado: 'Confirmado',
  en_preparacion: 'En preparación',
  despachado: 'Despachado',
  en_ruta: 'En ruta',
  entregado: 'Entregado',
  cancelado: 'Cancelado'
};

export const ORDER_FLOW = ['confirmado', 'en_preparacion', 'despachado', 'en_ruta', 'entregado'];

export function statusLabel(status, type = 'quote') {
  return (type === 'order' ? ORDER_STATUS : QUOTE_STATUS)[status] || status;
}

export function statusBadge(status, type = 'quote') {
  return `<span class="badge badge-${esc(status)}">${esc(statusLabel(status, type))}</span>`;
}

export function phoneDisplay(phone = '') {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.startsWith('51') && digits.length === 11) {
    return `+51 ${digits.slice(2, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`;
  }
  return digits;
}

export function waChatLink(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return `https://wa.me/${digits}`;
}

export function roleLabel(role) {
  return { admin: 'Administración', vendedor: 'Ventas', logistica: 'Logística' }[role] || role;
}

export function debounce(fn, wait = 250) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

export function todayISO() {
  const now = new Date();
  const offset = now.getTime() - now.getTimezoneOffset() * 60000;
  return new Date(offset).toISOString().slice(0, 10);
}
