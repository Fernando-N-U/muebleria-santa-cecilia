const express = require('express');
const { wrap, badRequest } = require('../lib/http');
const { hashPassword } = require('../lib/security');
const { toInt } = require('../lib/utils');

const ASSIGNABLE_ROLES = ['vendedor', 'logistica'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validateName(value, errors) {
  const name = String(value || '').trim();
  if (name.length < 3 || name.length > 80) {
    errors.push('El nombre debe tener entre 3 y 80 caracteres.');
    return undefined;
  }
  return name;
}

function validateRole(value, errors) {
  if (!ASSIGNABLE_ROLES.includes(value)) {
    errors.push('Solo puedes asignar los roles vendedor o logística.');
    return undefined;
  }
  return value;
}

module.exports = function adminUsersRoutes(repository) {
  const router = express.Router();

  router.get(
    '/',
    wrap(async (req, res) => {
      const employees = await repository.listEmployees();
      res.json({ employees });
    })
  );

  router.post(
    '/',
    wrap(async (req, res) => {
      const body = req.body || {};
      const errors = [];
      const name = validateName(body.name, errors);
      const role = validateRole(body.role, errors);

      const email = String(body.email || '').trim().toLowerCase();
      if (!EMAIL_PATTERN.test(email)) errors.push('Ingresa un correo electrónico válido.');

      const password = String(body.password || '');
      if (password.length < 8 || password.length > 100) {
        errors.push('La contraseña debe tener al menos 8 caracteres.');
      }

      if (errors.length) return badRequest(res, errors[0]);

      try {
        const employee = await repository.createEmployee({
          name,
          email,
          role,
          passwordHash: await hashPassword(password)
        });
        res.status(201).json({ employee });
      } catch (error) {
        if (String(error.message).includes('UNIQUE')) {
          return badRequest(res, 'Ya existe un usuario con ese correo electrónico.');
        }
        throw error;
      }
    })
  );

  router.patch(
    '/:id',
    wrap(async (req, res) => {
      const employee = await repository.getEmployeeById(toInt(req.params.id));
      if (!employee) {
        res.status(404).json({ error: 'Usuario no encontrado.' });
        return;
      }
      if (employee.role === 'admin') {
        res.status(403).json({ error: 'Las cuentas de administración no se editan desde este panel.' });
        return;
      }

      const body = req.body || {};
      const errors = [];
      const payload = {};

      if (body.name !== undefined) {
        const name = validateName(body.name, errors);
        if (name) payload.name = name;
      }
      if (body.role !== undefined) {
        const role = validateRole(body.role, errors);
        if (role) payload.role = role;
      }
      if (body.active !== undefined) {
        payload.active = ['true', '1', 'on', 'si', 'sí'].includes(String(body.active).toLowerCase());
      }
      if (body.password !== undefined && String(body.password) !== '') {
        const password = String(body.password);
        if (password.length < 8 || password.length > 100) {
          errors.push('La contraseña debe tener al menos 8 caracteres.');
        } else {
          payload.passwordHash = await hashPassword(password);
        }
      }

      if (errors.length) return badRequest(res, errors[0]);

      const updated = await repository.updateEmployee(employee.id, payload);
      res.json({ employee: updated });
    })
  );

  return router;
};
