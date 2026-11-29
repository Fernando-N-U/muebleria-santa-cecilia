const express = require('express');
const config = require('../config');
const { wrap } = require('../lib/http');
const { buildWhatsAppLink } = require('../lib/whatsapp');
const { requireAuth, requireRole } = require('../middleware/auth');
const adminProductsRoutes = require('./adminProducts');
const adminQuotesRoutes = require('./adminQuotes');
const adminOrdersRoutes = require('./adminOrders');
const adminUsersRoutes = require('./adminUsers');
const adminClientsRoutes = require('./adminClients');

module.exports = function adminRoutes(repository) {
  const router = express.Router();

  router.use(requireAuth);

  router.use('/products', requireRole('admin', 'vendedor'), adminProductsRoutes(repository));
  router.use('/quotes', requireRole('admin', 'vendedor'), adminQuotesRoutes(repository));
  router.use('/orders', requireRole('admin', 'vendedor', 'logistica'), adminOrdersRoutes(repository));
  router.use('/clients', requireRole('admin', 'vendedor', 'logistica'), adminClientsRoutes(repository));
  router.use('/users', requireRole('admin'), adminUsersRoutes(repository));

  router.get(
    '/stats',
    wrap(async (req, res) => {
      const stats = await repository.getStats();
      res.json({ ...stats, whatsappMode: config.whatsapp.mode });
    })
  );

  router.get(
    '/notifications',
    wrap(async (req, res) => {
      const notifications = await repository.listNotifications({ limit: 80 });
      res.json({
        notifications: notifications.map((notification) => ({
          ...notification,
          whatsappUrl:
            notification.status === 'enviado' ? null : buildWhatsAppLink(notification.phone, notification.message)
        }))
      });
    })
  );

  return router;
};
