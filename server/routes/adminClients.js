const express = require('express');
const config = require('../config');
const { wrap, badRequest } = require('../lib/http');
const { toInt } = require('../lib/utils');

const FILTERS = ['todos', 'con_cuenta', 'sin_cuenta', 'recurrentes'];

module.exports = function adminClientsRoutes(repository) {
  const router = express.Router();

  router.get(
    '/',
    wrap(async (req, res) => {
      const filter = String(req.query.filter || 'todos');
      if (!FILTERS.includes(filter)) {
        return badRequest(res, 'Filtro de clientes no válido.');
      }
      const search = String(req.query.search || '').trim().slice(0, 80);
      let clients = await repository.listClients({ search });
      if (filter === 'con_cuenta') clients = clients.filter((client) => client.hasAccount);
      if (filter === 'sin_cuenta') clients = clients.filter((client) => !client.hasAccount);
      if (filter === 'recurrentes') clients = clients.filter((client) => client.isVip);
      res.json({ clients });
    })
  );

  router.get(
    '/:id',
    wrap(async (req, res) => {
      const detail = await repository.getClientDetail(toInt(req.params.id));
      if (!detail) {
        res.status(404).json({ error: 'Cliente no encontrado.' });
        return;
      }
      res.json({ ...detail, vipThreshold: config.vip.minDeliveredOrders });
    })
  );

  return router;
};