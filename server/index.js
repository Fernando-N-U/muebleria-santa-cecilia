const path = require('node:path');
const express = require('express');
const config = require('./config');
const { initDatabase } = require('./db');
const { authenticate, authenticateClient } = require('./middleware/auth');
const publicRoutes = require('./routes/public');
const authRoutes = require('./routes/auth');
const clientRoutes = require('./routes/client');
const adminRoutes = require('./routes/admin');

async function main() {
  const repository = await initDatabase();

  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'same-origin');
    next();
  });
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));

  app.use('/uploads', express.static(config.uploadsDir, { maxAge: '7d' }));
  app.use(express.static(path.join(config.root, 'public')));

  app.get(
    '/api/health',
    (req, res) => res.json({ ok: true, whatsappMode: config.whatsapp.mode })
  );

  app.use(authenticate(repository));
  app.use(authenticateClient(repository));
  app.use('/api', publicRoutes(repository));
  app.use('/api/auth', authRoutes(repository));
  app.use('/api/client', clientRoutes(repository));
  app.use('/api/admin', adminRoutes(repository));

  app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada.' }));

  app.get('*', (req, res) => {
    res.sendFile(path.join(config.root, 'public', 'index.html'));
  });

  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    console.error('[error]', error);
    if (res.headersSent) return;
    const isApi = req.path.startsWith('/api/');
    const message =
      process.env.NODE_ENV === 'production' ? 'Ocurrió un error inesperado.' : error.message;
    if (isApi) res.status(500).json({ error: message });
    else res.status(500).send('Error interno del servidor.');
  });

  const server = app.listen(config.port, () => {
    console.log('');
    console.log('  Mueblería Santa Cecilia');
    console.log(`  Catálogo:  http://localhost:${config.port}`);
    console.log(`  Personal:  http://localhost:${config.port}/#/empleado/login`);
    console.log(`  Base de datos: ${config.db.driver} (${config.db.file})`);
    console.log(`  WhatsApp: ${config.whatsapp.mode === 'cloud' ? 'Cloud API conectada' : 'modo enlace manual (wa.me)'}`);
    console.log('');
  });

  const shutdown = () => {
    server.close(() => {
      repository.close();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((error) => {
  console.error('No se pudo iniciar la aplicación:', error);
  process.exit(1);
});
