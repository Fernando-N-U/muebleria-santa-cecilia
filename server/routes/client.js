const express = require('express');
const config = require('../config');
const { wrap, badRequest } = require('../lib/http');
const { hashPassword, verifyPassword, signToken } = require('../lib/security');
const { normalizePhone, isValidPeruMobile } = require('../lib/utils');
const { clientSessionCookie, clearClientSessionCookie } = require('../middleware/auth');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function requireClient(req, res, next) {
  if (!req.clientAccount) {
    res.status(401).json({ error: 'Inicia sesión con tu cuenta de cliente.' });
    return;
  }
  next();
}

module.exports = function clientRoutes(repository) {
  const router = express.Router();

  function startSession(res, account) {
    const maxAge = config.sessionHours * 3600;
    const token = signToken({ cid: account.id, exp: Date.now() + maxAge * 1000 }, config.sessionSecret);
    res.setHeader('Set-Cookie', clientSessionCookie(token, maxAge));
  }

  router.post(
    '/register',
    wrap(async (req, res) => {
      const body = req.body || {};
      const name = String(body.name || '').trim().replace(/\s+/g, ' ');
      const email = String(body.email || '').trim().toLowerCase();
      const phone = normalizePhone(body.phone);
      const password = String(body.password || '');
      const address = String(body.address || '').trim().slice(0, 250) || null;

      if (name.length < 3 || name.length > 80) {
        return badRequest(res, 'Ingresa tu nombre completo (entre 3 y 80 caracteres).');
      }
      if (!EMAIL_REGEX.test(email) || email.length > 120) {
        return badRequest(res, 'Ingresa un correo electrónico válido.');
      }
      if (!isValidPeruMobile(phone)) {
        return badRequest(res, 'Ingresa un WhatsApp válido de 9 dígitos, por ejemplo 987654321.');
      }
      if (password.length < 8 || password.length > 100) {
        return badRequest(res, 'La contraseña debe tener entre 8 y 100 caracteres.');
      }
      if (await repository.findClientAccountByEmail(email)) {
        return badRequest(res, 'Ya existe una cuenta con ese correo. Inicia sesión.');
      }
      if (await repository.findClientAccountByPhone(phone)) {
        return badRequest(res, 'Ya existe una cuenta con ese número de WhatsApp. Inicia sesión.');
      }

      let account;
      try {
        account = await repository.createClientAccount({
          name,
          email,
          phone,
          passwordHash: hashPassword(password),
          address
        });
      } catch (error) {
        if (String(error.message || '').includes('UNIQUE')) {
          return badRequest(res, 'Ya existe una cuenta con ese correo o número de WhatsApp.');
        }
        throw error;
      }

      startSession(res, account);
      res.status(201).json({ account });
    })
  );

  router.post(
    '/login',
    wrap(async (req, res) => {
      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');
      if (!email || !password) {
        return badRequest(res, 'Ingresa tu correo y contraseña.');
      }
      const found = await repository.findClientAccountByEmail(email);
      if (!found || !verifyPassword(password, found.passwordHash)) {
        res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
        return;
      }
      const account = await repository.getClientAccount(found.id);
      startSession(res, account);
      res.json({ account });
    })
  );

  router.post('/logout', (req, res) => {
    res.setHeader('Set-Cookie', clearClientSessionCookie());
    res.json({ ok: true });
  });

  router.get(
    '/me',
    wrap(async (req, res) => {
      if (!req.clientAccount) {
        res.status(401).json({ error: 'No hay una sesión de cliente activa.' });
        return;
      }
      res.json({ account: req.clientAccount, vipThreshold: config.vip.minDeliveredOrders });
    })
  );

  router.patch(
    '/profile',
    requireClient,
    wrap(async (req, res) => {
      const body = req.body || {};
      const changes = {};

      if (body.name !== undefined) {
        const name = String(body.name || '').trim().replace(/\s+/g, ' ');
        if (name.length < 3 || name.length > 80) {
          return badRequest(res, 'Ingresa tu nombre completo (entre 3 y 80 caracteres).');
        }
        changes.name = name;
      }
      if (body.address !== undefined) {
        changes.address = String(body.address || '').trim().slice(0, 250) || null;
      }
      if (!Object.keys(changes).length) {
        return badRequest(res, 'No hay cambios para guardar.');
      }

      await repository.updateClientProfile(req.clientAccount.clientId, changes);
      const account = await repository.getClientAccount(req.clientAccount.id);
      res.json({ account });
    })
  );

  router.get(
    '/dashboard',
    requireClient,
    wrap(async (req, res) => {
      const [quotes, orders] = await Promise.all([
        repository.listQuotesByClient(req.clientAccount.clientId),
        repository.listOrdersByClient(req.clientAccount.clientId)
      ]);
      res.json({ account: req.clientAccount, quotes, orders });
    })
  );

  return router;
};