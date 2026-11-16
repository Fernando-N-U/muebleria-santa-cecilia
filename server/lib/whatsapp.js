const { whatsapp } = require('../config');

function buildWhatsAppLink(phone, text) {
  const digits = String(phone || '').replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

async function sendMessage(phone, text) {
  if (whatsapp.mode === 'cloud') {
    if (!whatsapp.token || !whatsapp.phoneNumberId) {
      return {
        mode: 'cloud',
        status: 'error',
        url: buildWhatsAppLink(phone, text),
        error: 'Faltan WHATSAPP_TOKEN o WHATSAPP_PHONE_NUMBER_ID en la configuración.'
      };
    }
    try {
      const response = await fetch(
        `https://graph.facebook.com/${whatsapp.apiVersion}/${whatsapp.phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${whatsapp.token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: phone,
            type: 'text',
            text: { preview_url: false, body: text }
          })
        }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return {
          mode: 'cloud',
          status: 'error',
          url: buildWhatsAppLink(phone, text),
          error: data?.error?.message || `WhatsApp Cloud API respondió ${response.status}.`
        };
      }
      return { mode: 'cloud', status: 'enviado', url: null, error: null, providerId: data?.messages?.[0]?.id };
    } catch (error) {
      return {
        mode: 'cloud',
        status: 'error',
        url: buildWhatsAppLink(phone, text),
        error: error.message
      };
    }
  }

  return {
    mode: 'link',
    status: 'pendiente',
    url: buildWhatsAppLink(phone, text),
    error: null
  };
}

module.exports = { sendMessage, buildWhatsAppLink };
