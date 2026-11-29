const express = require('express');
const { wrap, badRequest } = require('../lib/http');
const { sendMessage } = require('../lib/whatsapp');
const { quoteMessage, orderStatusMessage, toCents, toInt, nowIso } = require('../lib/utils');

const QUOTE_STATUSES = ['pendiente', 'en_revision', 'cotizada', 'aceptada', 'rechazada'];

function parseDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : value;
}

module.exports = function adminQuotesRoutes(repository) {
  const router = express.Router();

  router.get(
    '/',
    wrap(async (req, res) => {
      const status = String(req.query.status || '');
      if (status && !QUOTE_STATUSES.includes(status)) {
        return badRequest(res, 'Estado de cotización no válido.');
      }
      const quotes = await repository.listQuotes({ status });
      res.json({ quotes });
    })
  );

  router.get(
    '/:id',
    wrap(async (req, res) => {
      const quote = await repository.getQuote(toInt(req.params.id));
      if (!quote) {
        res.status(404).json({ error: 'Cotización no encontrada.' });
        return;
      }
      const [notifications, order] = await Promise.all([
        repository.listNotifications({ quoteId: quote.id }),
        repository.getOrderByQuoteId(quote.id)
      ]);
      res.json({ quote, notifications, order });
    })
  );

  router.post(
    '/:id/quote',
    wrap(async (req, res) => {
      const quote = await repository.getQuote(toInt(req.params.id));
      if (!quote) {
        res.status(404).json({ error: 'Cotización no encontrada.' });
        return;
      }
      if (['aceptada', 'rechazada'].includes(quote.status)) {
        return badRequest(res, 'Esta cotización ya está cerrada y no admite cambios de precio.');
      }
      const priceCents = toCents(req.body?.price);
      if (!priceCents || priceCents <= 0) {
        return badRequest(res, 'Ingresa un precio válido mayor a cero.');
      }
      const extraMessage = String(req.body?.message || '').trim().slice(0, 600);

      const updated = await repository.updateQuote(quote.id, {
        quotedPriceCents: priceCents,
        quoteMessage: extraMessage || null,
        quotedAt: nowIso(),
        employeeId: req.employee.id,
        status: 'cotizada'
      });

      const text = quoteMessage(updated, updated.client);
      const result = await sendMessage(updated.client.phone, text);
      const notification = await repository.createNotification({
        quoteId: updated.id,
        kind: 'cotizacion',
        phone: updated.client.phone,
        message: text,
        mode: result.mode,
        status: result.status,
        error: result.error
      });

      res.json({ quote: updated, notification, whatsapp: result });
    })
  );

  router.patch(
    '/:id',
    wrap(async (req, res) => {
      const quote = await repository.getQuote(toInt(req.params.id));
      if (!quote) {
        res.status(404).json({ error: 'Cotización no encontrada.' });
        return;
      }
      const body = req.body || {};
      const changes = {};

      if (body.status !== undefined) {
        const status = String(body.status);
        if (!['pendiente', 'en_revision', 'aceptada', 'rechazada'].includes(status)) {
          return badRequest(res, 'Estado no permitido. Usa el envío de cotización para marcarla como cotizada.');
        }
        if (status === 'aceptada' && !quote.quotedPriceCents) {
          return badRequest(res, 'Primero envía la cotización con un precio antes de marcarla como aceptada.');
        }
        changes.status = status;
      }
      if (body.adminNotes !== undefined) {
        changes.adminNotes = String(body.adminNotes || '').trim().slice(0, 1000) || null;
      }
      const updated = await repository.updateQuote(quote.id, changes);
      res.json({ quote: updated });
    })
  );

  router.post(
    '/:id/order',
    wrap(async (req, res) => {
      const quote = await repository.getQuote(toInt(req.params.id));
      if (!quote) {
        res.status(404).json({ error: 'Cotización no encontrada.' });
        return;
      }
      if (quote.status === 'rechazada') {
        return badRequest(res, 'No se puede crear un pedido de una cotización rechazada.');
      }
      if (!quote.quotedPriceCents) {
        return badRequest(res, 'Primero registra y envía la cotización con su precio.');
      }
      const existing = await repository.getOrderByQuoteId(quote.id);
      if (existing) {
        res.status(409).json({ error: `Esta cotización ya tiene el pedido ${existing.code}.`, order: existing });
        return;
      }

      const body = req.body || {};
      const promisedDate = parseDate(body.promisedDate);
      if (promisedDate === undefined) {
        return badRequest(res, 'La fecha estimada de entrega no es válida.');
      }

      const order = await repository.createOrder({
        quoteId: quote.id,
        clientId: quote.clientId,
        title: quote.title,
        totalCents: quote.quotedPriceCents,
        status: 'confirmado',
        deliveryAddress:
          String(body.deliveryAddress || '').trim().slice(0, 250) || quote.client.address || null,
        promisedDate,
        notes: String(body.notes || '').trim().slice(0, 1000) || null
      });

      await repository.updateQuote(quote.id, {
        status: 'aceptada',
        employeeId: req.employee.id
      });

      const text = orderStatusMessage(order, quote.client);
      const result = await sendMessage(quote.client.phone, text);
      const notification = await repository.createNotification({
        orderId: order.id,
        kind: 'estado',
        phone: quote.client.phone,
        message: text,
        mode: result.mode,
        status: result.status,
        error: result.error
      });

      res.status(201).json({ order, notification, whatsapp: result });
    })
  );

  return router;
};
