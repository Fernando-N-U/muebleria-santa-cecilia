const config = require('../config');
const { verifyToken, parseCookies } = require('../lib/security');

const COOKIE_NAME = 'msc_session';
const CLIENT_COOKIE_NAME = 'msc_client';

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

function authenticateClient(repository) {
  return async function authenticateClientRequest(req, res, next) {
    req.clientAccount = null;
    const cookies = parseCookies(req.headers.cookie || '');
    const token = cookies[CLIENT_COOKIE_NAME];
    const payload = token ? verifyToken(token, config.sessionSecret) : null;
    if (!payload || !payload.cid) {
      next();
      return;
    }
    try {
      const account = await repository.getClientAccount(payload.cid);
      if (account) req.clientAccount = account;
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

function buildCookie(name, token, maxAgeSeconds) {
  const parts = [
    `${name}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`
  ];
  if (process.env.NODE_ENV === 'production') parts.push('Secure');
  return parts.join('; ');
}

function sessionCookie(token, maxAgeSeconds) {
  return buildCookie(COOKIE_NAME, token, maxAgeSeconds);
}

function clearSessionCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

function clientSessionCookie(token, maxAgeSeconds) {
  return buildCookie(CLIENT_COOKIE_NAME, token, maxAgeSeconds);
}

function clearClientSessionCookie() {
  return `${CLIENT_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

module.exports = {
  authenticate,
  authenticateClient,
  requireAuth,
  requireRole,
  sessionCookie,
  clearSessionCookie,
  clientSessionCookie,
  clearClientSessionCookie
};
