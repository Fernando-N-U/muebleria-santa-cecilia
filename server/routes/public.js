const express = require('express');
const { wrap, badRequest } = require('../lib/http');
const { uploadSingle, uploadedPath, removeUploaded } = require('../lib/upload');
const {
  toNumber,
  toInt,
  normalizePhone,
  isValidPeruMobile
} = require('../lib/utils');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validateMeasure(value, label) {
  if (value === null || value === undefined || value === '') return null;
  if (value < 10 || value > 1000) {
    throw new Error(`${label} debe estar entre 10 y 1000 cm.`);
  }
  return value;
}

module.exports = function publicRoutes(repository) {
  const router = express.Router();

  router.get(
    '/catalog',
    wrap(async (req, res) => {
      const search = String(req.query.search || '').trim().slice(0, 80);
      const category = String(req.query.category || '').trim().slice(0, 80);
      const [products, categories] = await Promise.all([
        repository.listProducts({ search, category }),
        repository.listCategories()
      ]);
      res.json({ products, categories });
    })
  );

  router.get(
    '/catalog/:id',
    wrap(async (req, res) => {
      const product = await repository.getProduct(toInt(req.params.id));
      if (!product) {
        res.status(404).json({ error: 'Producto no encontrado.' });
        return;
      }
      res.json({ product });
    })
  );

  router.post(
    '/quotes',
    uploadSingle('reference'),
    wrap(async (req, res) => {
      const body = req.body || {};
      const fail = (message) => {
        removeUploaded(req.file);
        return badRequest(res, message);
      };

      const account = req.clientAccount;
      const clientName = account ? account.name : String(body.clientName || '').trim();
      const phone = account ? account.phone : normalizePhone(body.phone);
      const email = account ? account.email : String(body.email || '').trim();
      const description = String(body.description || '').trim();
      const quantity = toInt(body.quantity, 1);

      if (clientName.length < 3 || clientName.length > 80) {
        return fail('Ingresa tu nombre completo (entre 3 y 80 caracteres).');
      }
      if (!isValidPeruMobile(phone)) {
        return fail('Ingresa un número de WhatsApp válido de 9 dígitos, por ejemplo 987654321.');
      }
      if (email && !EMAIL_REGEX.test(email)) {
        return fail('El correo electrónico no es válido.');
      }
      if (description.length < 10) {
        return fail('Cuéntanos qué mueble necesitas (mínimo 10 caracteres).');
      }
      if (description.length > 1200) {
        return fail('La descripción no debe superar los 1200 caracteres.');
      }
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
        return fail('La cantidad debe estar entre 1 y 20.');
      }

      let product = null;
      if (body.sourceProductId) {
        product = await repository.getProduct(toInt(body.sourceProductId));
        if (!product) return fail('El producto base ya no está disponible.');
      }

      let widthCm;
      let heightCm;
      let depthCm;
      try {
        widthCm = validateMeasure(toNumber(body.widthCm) ?? product?.widthCm ?? null, 'El ancho');
        heightCm = validateMeasure(toNumber(body.heightCm) ?? product?.heightCm ?? null, 'El alto');
        depthCm = validateMeasure(toNumber(body.depthCm) ?? product?.depthCm ?? null, 'La profundidad');
      } catch (error) {
        return fail(error.message);
      }

      const material = String(body.material || product?.material || '').trim().slice(0, 100);
      const color = String(body.color || product?.color || '').trim().slice(0, 100);
      const title =
        String(body.title || '').trim().slice(0, 120) ||
        (product ? `${product.name} (personalizado)` : 'Mueble a medida');

      const client = account
        ? { id: account.clientId }
        : await repository.upsertClient({ name: clientName, phone, email });
      const quote = await repository.createQuote({
        clientId: client.id,
        sourceProductId: product?.id || null,
        title,
        description,
        widthCm,
        heightCm,
        depthCm,
        material,
        color,
        quantity,
        referenceImage: uploadedPath(req.file)
      });

      res.status(201).json({
        message: 'Solicitud registrada. Un asesor te enviará la cotización por WhatsApp.',
        quote: {
          id: quote.id,
          code: quote.code,
          title: quote.title,
          createdAt: quote.createdAt
        }
      });
    })
  );

  return router;
};
