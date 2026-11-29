const config = require('../config');

const threshold = config.vip.minDeliveredOrders;

function isVipClient(client) {
  if (!client || !client.hasAccount) return false;
  return Number(client.deliveredOrders || 0) >= threshold;
}

module.exports = { threshold, isVipClient };