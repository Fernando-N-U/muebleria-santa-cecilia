const fs = require('node:fs');
const path = require('node:path');
const config = require('../server/config');

const files = [config.db.file, `${config.db.file}-wal`, `${config.db.file}-shm`];
let removed = 0;
let busy = false;

for (const file of files) {
  if (!fs.existsSync(file)) continue;
  try {
    fs.unlinkSync(file);
    removed++;
  } catch (error) {
    if (error.code === 'EBUSY' || error.code === 'EPERM') {
      busy = true;
      continue;
    }
    throw error;
  }
}

if (busy) {
  console.error('La base de datos está en uso. Detén el servidor (Ctrl + C) y vuelve a ejecutar npm run db:reset.');
  process.exit(1);
}

console.log(
  removed
    ? `Base de datos eliminada (${path.relative(config.root, config.db.file)}). Se regenerará con datos de demostración al iniciar.`
    : 'No existía una base de datos para eliminar.'
);
