const express = require('express');
const { wrap, badRequest } = require('../lib/http');
const { uploadSingle, uploadedPath } = require('../lib/upload');
const { toCents, toNumber, toInt } = require('../lib/utils');

function parseActive(value) {
  if (value === undefined) return undefined;
  return ['true', '1', 'on', 'si', 'sí'].includes(String(value).toLowerCase());
}

function buildProductPayload(body, { partial = false } = {}) {
  const payload = {};
  const errors = [];

  if (!partial || body.name !== undefined) {
    const name = String(body.name || '').trim();
    if (name.length < 2 || name.length > 120) errors.push('El nombre debe tener entre 2 y 120 caracteres.');
    else payload.name = name;
  }
  if (!partial || body.category !== undefined) {
    const category = String(body.category || '').trim();
    if (!category) errors.push('Selecciona una categoría.');
    else payload.category = category.slice(0, 60);
  }
  if (!partial || body.price !== undefined) {
    const priceCents = toCents(body.price);
    if (priceCents === null || priceCents <= 0) errors.push('Ingresa un precio válido mayor a cero.');
    else payload.priceCents = priceCents;
  }
  if (!partial || body.stock !== undefined) {
    const stock = toInt(body.stock, 0);
    if (stock < 0) errors.push('El stock no puede ser negativo.');
    else payload.stock = stock;
  }
  if (body.description !== undefined || !partial) {
    payload.description = String(body.description || '').trim().slice(0, 2000) || null;
  }
  if (body.sku !== undefined || !partial) {
    payload.sku = String(body.sku || '').trim().slice(0, 40) || null;
  }
  if (body.material !== undefined || !partial) {
    payload.material = String(body.material || '').trim().slice(0, 100) || null;
  }
  if (body.color !== undefined || !partial) {
    payload.color = String(body.color || '').trim().slice(0, 100) || null;
  }
  for (const [field, label] of [
    ['widthCm', 'ancho'],
    ['heightCm', 'alto'],
    ['depthCm', 'profundidad']
  ]) {
    if (body[field] !== undefined) {
      const value = toNumber(body[field]);
      if (value !== null && (value < 10 || value > 1000)) {
        errors.push(`El ${label} debe estar entre 10 y 1000 cm.`);
      } else {
        payload[field] = value;
      }
    } else if (!partial) {
      payload[field] = null;
    }
  }
  if (body.active !== undefined) payload.active = parseActive(body.active);

  return { payload, errors };
}

module.exports = function adminProductsRoutes(repository) {
  const router = express.Router();

  router.get(
    '/',
    wrap(async (req, res) => {
      const products = await repository.listProducts({ includeInactive: true });
      res.json({ products });
    })
  );

  router.get(
    '/:id',
    wrap(async (req, res) => {
      const product = await repository.getProduct(toInt(req.params.id), true);
      if (!product) {
        res.status(404).json({ error: 'Producto no encontrado.' });
        return;
      }
      res.json({ product });
    })
  );

  router.post(
    '/',
    uploadSingle('image'),
    wrap(async (req, res) => {
      const { payload, errors } = buildProductPayload(req.body || {});
      if (errors.length) return badRequest(res, errors[0]);
      if (req.file) payload.imagePath = uploadedPath(req.file);
      try {
        const product = await repository.createProduct(payload);
        res.status(201).json({ product });
      } catch (error) {
        if (String(error.message).includes('UNIQUE')) {
          return badRequest(res, 'Ya existe un producto con ese SKU.');
        }
        throw error;
      }
    })
  );

  router.patch(
    '/:id',
    uploadSingle('image'),
    wrap(async (req, res) => {
      const product = await repository.getProduct(toInt(req.params.id), true);
      if (!product) {
        res.status(404).json({ error: 'Producto no encontrado.' });
        return;
      }
      const { payload, errors } = buildProductPayload(req.body || {}, { partial: true });
      if (errors.length) return badRequest(res, errors[0]);
      if (req.file) payload.imagePath = uploadedPath(req.file);
      try {
        const updated = await repository.updateProduct(product.id, payload);
        res.json({ product: updated });
      } catch (error) {
        if (String(error.message).includes('UNIQUE')) {
          return badRequest(res, 'Ya existe un producto con ese SKU.');
        }
        throw error;
      }
    })
  );

  router.delete(
    '/:id',
    wrap(async (req, res) => {
      const product = await repository.getProduct(toInt(req.params.id), true);
      if (!product) {
        res.status(404).json({ error: 'Producto no encontrado.' });
        return;
      }
      const updated = await repository.updateProduct(product.id, { active: false });
      res.json({ product: updated, message: 'Producto desactivado del catálogo.' });
    })
  );

  return router;
};
