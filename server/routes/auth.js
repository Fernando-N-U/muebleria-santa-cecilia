const express = require('express');
const config = require('../config');
const { wrap, badRequest } = require('../lib/http');
const { verifyPassword, signToken } = require('../lib/security');
const { requireAuth, sessionCookie, clearSessionCookie } = require('../middleware/auth');

module.exports = function authRoutes(repository) {
  const router = express.Router();

  router.post(
    '/login',
    wrap(async (req, res) => {
      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');
      if (!email || !password) {
        return badRequest(res, 'Ingresa tu correo y contraseña.');
      }
      const employee = await repository.findEmployeeByEmail(email);
      if (!employee || !verifyPassword(password, employee.passwordHash)) {
        res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
        return;
      }
      const maxAge = config.sessionHours * 3600;
      const token = signToken(
        {
          eid: employee.id,
          name: employee.name,
          email: employee.email,
          role: employee.role,
          exp: Date.now() + maxAge * 1000
        },
        config.sessionSecret
      );
      res.setHeader('Set-Cookie', sessionCookie(token, maxAge));
      res.json({ employee: { id: employee.id, name: employee.name, email: employee.email, role: employee.role } });
    })
  );

  router.post('/logout', (req, res) => {
    res.setHeader('Set-Cookie', clearSessionCookie());
    res.json({ ok: true });
  });

  router.get('/me', requireAuth, (req, res) => {
    res.json({ employee: req.employee });
  });

  return router;
};
