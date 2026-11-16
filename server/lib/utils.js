const { whatsapp } = require('../config');

function toCents(value) {
  if (value === null || value === undefined || value === '') return null;
  const normalized = String(value).replace(/[^\d.,-]/g, '').replace(/,/g, '.');
  const number = Number(normalized);
  if (!Number.isFinite(number) || number < 0) return null;
  return Math.round(number * 100);
}

function toNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(String(value).replace(',', '.'));
  if (!Number.isFinite(number) || number < 0) return null;
  return number;
}

function toInt(value, fallback = 0) {
  const number = Number.parseInt(value, 10);
  return Number.isFinite(number) ? number : fallback;
}

const soles = new Intl.NumberFormat('es-PE', {
  style: 'currency',
  currency: 'PEN',
  minimumFractionDigits: 2
});

function formatMoney(cents) {
  if (cents === null || cents === undefined) return '';
  return soles.format(cents / 100).replace(/\u00A0/g, ' ');
}

function formatDate(iso) {
  if (!iso) return '';
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(iso);
  const date = new Date(dateOnly ? `${iso}T12:00:00Z` : iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: dateOnly ? 'UTC' : 'America/Lima'
  }).format(date);
}

function nowIso() {
  return new Date().toISOString();
}

function padCode(prefix, id) {
  return `${prefix}-${String(id).padStart(4, '0')}`;
}

function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('51') && digits.length === 11) return digits;
  if (digits.length === 9 && digits.startsWith('9')) return `51${digits}`;
  if (digits.length > 11) return digits.slice(-11);
  return digits;
}

function isValidPeruMobile(normalized) {
  return /^519\d{8}$/.test(normalized || '');
}

function measure(value) {
  if (value === null || value === undefined || value === '') return null;
  return `${Number(value).toLocaleString('es-PE')} cm`;
}

function quoteMessage(quote, client) {
  const lines = [
    `Hola ${client.name.split(' ')[0]}, gracias por solicitar una cotización en ${whatsapp.businessName}.`,
    '',
    `*Cotización ${quote.code}*`,
    quote.title
  ];
  const dimensions = [quote.widthCm, quote.heightCm, quote.depthCm].filter((v) => v != null);
  if (dimensions.length === 3) {
    lines.push(`Medidas: ${dimensions.map(measure).join(' x ')}`);
  } else if (dimensions.length) {
    lines.push(`Medidas: ${dimensions.map(measure).join(' / ')}`);
  }
  if (quote.material) lines.push(`Material: ${quote.material}`);
  if (quote.color) lines.push(`Acabado: ${quote.color}`);
  if (quote.quantity) lines.push(`Cantidad: ${quote.quantity}`);
  lines.push(`Precio total: ${formatMoney(quote.quotedPriceCents)}`);
  if (quote.quoteMessage) lines.push('', quote.quoteMessage);
  lines.push('', `Validez de la cotización: ${whatsapp.quoteValidityDays} días.`);
  lines.push('Cualquier consulta, respóndenos por este mismo chat.');
  return lines.join('\n');
}

const ORDER_STATUS_LABELS = {
  confirmado: 'Pedido confirmado',
  en_preparacion: 'En preparación',
  despachado: 'Despachado',
  en_ruta: 'En ruta',
  entregado: 'Entregado',
  cancelado: 'Cancelado'
};

const QUOTE_STATUS_LABELS = {
  pendiente: 'Pendiente',
  en_revision: 'En revisión',
  cotizada: 'Cotizada',
  aceptada: 'Aceptada',
  rechazada: 'Rechazada'
};

function orderStatusMessage(order, client) {
  const name = client.name.split(' ')[0];
  const label = ORDER_STATUS_LABELS[order.status];
  const messages = {
    confirmado: `Hola ${name}, confirmamos tu pedido *${order.code}* en ${whatsapp.businessName} por un total de ${formatMoney(order.totalCents)}. Te avisaremos en cada etapa de la entrega.`,
    en_preparacion: `Hola ${name}, tu pedido *${order.code}* ya está en preparación en nuestro taller.`,
    despachado: `Hola ${name}, tu pedido *${order.code}* fue despachado. Coordinaremos la entrega contigo.`,
    en_ruta: `Hola ${name}, tu pedido *${order.code}* está en ruta hacia tu domicilio.`,
    entregado: `Hola ${name}, tu pedido *${order.code}* fue entregado. Gracias por confiar en ${whatsapp.businessName}.`,
    cancelado: `Hola ${name}, el pedido *${order.code}* fue cancelado. Escríbenos para revisar tu caso.`
  };
  const base = messages[order.status] || `Actualización de tu pedido ${order.code}: ${label}.`;
  const extra = [];
  if (order.status === 'en_ruta' && order.deliveryAddress) {
    extra.push(`Dirección de entrega: ${order.deliveryAddress}`);
  }
  if (order.promisedDate && ['confirmado', 'en_preparacion', 'despachado'].includes(order.status)) {
    extra.push(`Fecha estimada de entrega: ${formatDate(order.promisedDate)}`);
  }
  return [base, ...extra].join('\n');
}

module.exports = {
  toCents,
  toNumber,
  toInt,
  formatMoney,
  formatDate,
  nowIso,
  padCode,
  normalizePhone,
  isValidPeruMobile,
  quoteMessage,
  orderStatusMessage,
  ORDER_STATUS_LABELS,
  QUOTE_STATUS_LABELS
};
