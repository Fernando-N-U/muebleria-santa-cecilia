const config = require('../config');
const { verifyToken, parseCookies } = require('../lib/security');

const COOKIE_NAME = 'msc_session';

function authenticate(repository) {
  return async function authenticateRequest(req, res, next) {
    const cookies = parseCookies(req.headers.cookie || '');
    const token = cookies[COOKIE_NAME];
    const payload = token ? verifyToken(token, config.sessionSecret) : null;
    req.employee = null;
    if (!payload) {
      next();
      return;
    }
    try {
      const employee = await repository.getEmployee(payload.eid);
      if (employee) {
        req.employee = { id: employee.id, name: employee.name, role: employee.role, email: employee.email };
      }
    } catch (error) {
      next(error);
      return;
    }
    next();
  };
}

function requireAuth(req, res, next) {
  if (!req.employee) {
    res.status(401).json({ error: 'Debes iniciar sesión para acceder al panel.' });
    return;
  }
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.employee) {
      res.status(401).json({ error: 'Debes iniciar sesión para acceder al panel.' });
      return;
    }
    if (!roles.includes(req.employee.role)) {
      res.status(403).json({ error: 'Tu rol no tiene permisos para esta acción.' });
      return;
    }
    next();
  };
}

function sessionCookie(token, maxAgeSeconds) {
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`
  ];
  if (process.env.NODE_ENV === 'production') parts.push('Secure');
  return parts.join('; ');
}

function clearSessionCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

module.exports = { authenticate, requireAuth, requireRole, sessionCookie, clearSessionCookie };
