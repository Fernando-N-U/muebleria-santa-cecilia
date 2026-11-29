const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const ENV_FILE = path.join(ROOT, '.env');

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnvFile(ENV_FILE);

function resolveFromRoot(value) {
  return path.isAbsolute(value) ? value : path.join(ROOT, value);
}

const isProduction = process.env.NODE_ENV === 'production';
const sessionSecret = process.env.SESSION_SECRET || 'cambia-esta-clave-en-produccion';

if (isProduction && sessionSecret.length < 32) {
  throw new Error(
    'Configura SESSION_SECRET con al menos 32 caracteres antes de iniciar en producción (NODE_ENV=production).'
  );
}

const whatsappToken = process.env.WHATSAPP_TOKEN || '';
const whatsappPhoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
const defaultWhatsappMode = whatsappToken && whatsappPhoneNumberId ? 'cloud' : 'link';

const vipMinDeliveredOrders = (() => {
  const value = Number.parseInt(process.env.VIP_MIN_DELIVERED_ORDERS || '3', 10);
  return Number.isFinite(value) && value > 0 ? value : 3;
})();

module.exports = {
  root: ROOT,
  port: Number(process.env.PORT || 3000),
  sessionSecret,
  sessionHours: Number(process.env.SESSION_HOURS || 12),
  db: {
    driver: process.env.DB_DRIVER || 'sqlite',
    file: resolveFromRoot(process.env.DB_FILE || 'data/app.db')
  },
  uploadsDir: resolveFromRoot(process.env.UPLOADS_DIR || 'uploads'),
  maxUploadBytes: 6 * 1024 * 1024,
  seedDemoData: process.env.SEED_DEMO !== 'false',
  vip: {
    minDeliveredOrders: vipMinDeliveredOrders
  },
  whatsapp: {
    mode: (process.env.WHATSAPP_MODE || defaultWhatsappMode).toLowerCase(),
    token: whatsappToken,
    phoneNumberId: whatsappPhoneNumberId,
    apiVersion: process.env.WHATSAPP_API_VERSION || 'v21.0',
    businessName: 'Muebles Santa Cecilia',
    quoteValidityDays: Number(process.env.QUOTE_VALIDITY_DAYS || 15)
  }
};
