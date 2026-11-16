const express = require('express');
const { wrap, badRequest } = require('../lib/http');
const { sendMessage } = require('../lib/whatsapp');
const { orderStatusMessage, ORDER_STATUS_LABELS, toInt } = require('../lib/utils');

function parseDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : value;
}

const NEXT_STATUS = {
  confirmado: ['en_preparacion'],
  en_preparacion: ['despachado'],
  despachado: ['en_ruta'],
  en_ruta: ['entregado'],
  entregado: [],
  cancelado: []
};

function transitionError(current, next) {
  const currentLabel = ORDER_STATUS_LABELS[current];
  const nextLabel = ORDER_STATUS_LABELS[next];
  if (!NEXT_STATUS[current]) return 'Estado de pedido no válido.';
  if (!NEXT_STATUS[current].length) {
    return `El pedido ya está ${currentLabel.toLowerCase()} y no admite más cambios de estado.`;
  }
  return `No puedes pasar de "${currentLabel}" a "${nextLabel}". El pedido avanza etapa por etapa; para cerrarlo antes, usa Cancelar.`;
}

module.exports = function adminOrdersRoutes(repository) {
  const router = express.Router();

  router.get(
    '/',
    wrap(async (req, res) => {
      const status = String(req.query.status || '');
      if (status && !ORDER_STATUS_LABELS[status]) {
        return badRequest(res, 'Estado de pedido no válido.');
      }
      const orders = await repository.listOrders({ status });
      res.json({ orders });
    })
  );

  router.get(
    '/:id',
    wrap(async (req, res) => {
      const order = await repository.getOrder(toInt(req.params.id));
      if (!order) {
        res.status(404).json({ error: 'Pedido no encontrado.' });
        return;
      }
      const [notifications, quote] = await Promise.all([
        repository.listNotifications({ orderId: order.id }),
        order.quoteId ? repository.getQuote(order.quoteId) : Promise.resolve(null)
      ]);
      res.json({ order, notifications, quote });
    })
  );

  router.patch(
    '/:id',
    wrap(async (req, res) => {
      const order = await repository.getOrder(toInt(req.params.id));
      if (!order) {
        res.status(404).json({ error: 'Pedido no encontrado.' });
        return;
      }
      const body = req.body || {};
      const changes = {};
      let statusChanged = false;

      if (body.status !== undefined) {
        const status = String(body.status);
        if (!ORDER_STATUS_LABELS[status]) return badRequest(res, 'Estado de pedido no válido.');
        if (status !== order.status) {
          const allowed = NEXT_STATUS[order.status] || [];
          const allowedWithCancel = allowed.length ? [...allowed, 'cancelado'] : [];
          if (!allowedWithCancel.includes(status)) {
            return badRequest(res, transitionError(order.status, status));
          }
          changes.status = status;
          statusChanged = true;
        }
      }
      if (body.deliveryAddress !== undefined) {
        changes.deliveryAddress = String(body.deliveryAddress || '').trim().slice(0, 250) || null;
      }
      if (body.notes !== undefined) {
        changes.notes = String(body.notes || '').trim().slice(0, 1000) || null;
      }
      if (body.promisedDate !== undefined) {
        const promisedDate = parseDate(body.promisedDate);
        if (promisedDate === undefined) return badRequest(res, 'La fecha estimada de entrega no es válida.');
        changes.promisedDate = promisedDate;
      }

      const updated = await repository.updateOrder(order.id, changes);
      if (!statusChanged) {
        res.json({ order: updated });
        return;
      }

      const text = orderStatusMessage(updated, updated.client);
      const result = await sendMessage(updated.client.phone, text);
      const notification = await repository.createNotification({
        orderId: updated.id,
        kind: 'estado',
        phone: updated.client.phone,
        message: text,
        mode: result.mode,
        status: result.status,
        error: result.error
      });

      res.json({ order: updated, notification, whatsapp: result });
    })
  );

  return router;
};
