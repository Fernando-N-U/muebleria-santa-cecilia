const fs = require('node:fs');
const path = require('node:path');
const config = require('../config');
const { SqliteRepository } = require('./sqliteRepository');
const { hashPassword } = require('../lib/security');
const { PRODUCTS, EMPLOYEES } = require('./seedData');

/**
 * Punto único de creación del acceso a datos.
 * Para migrar a PostgreSQL u otro motor, implementa la misma interfaz
 * (métodos de SqliteRepository) en un nuevo archivo y regístralo aquí.
 */
function createRepository() {
  const driver = config.db.driver;
  if (driver === 'sqlite') {
    fs.mkdirSync(path.dirname(config.db.file), { recursive: true });
    return new SqliteRepository(config.db.file);
  }
  throw new Error(
    `Motor de base de datos "${driver}" no implementado. Use DB_DRIVER=sqlite o agregue un repositorio para este motor.`
  );
}

function migrate(repository) {
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  repository.exec(schema);
  if (!repository.hasColumn('clients', 'address')) {
    repository.exec('ALTER TABLE clients ADD COLUMN address TEXT');
  }
}

async function seed(repository) {
  if (!config.seedDemoData) return;

  if ((await repository.countEmployees()) === 0) {
    for (const employee of EMPLOYEES) {
      await repository.createEmployee({
        name: employee.name,
        email: employee.email,
        passwordHash: hashPassword(employee.password),
        role: employee.role
      });
    }
  }

  const products = await repository.listProducts({ includeInactive: true });
  if (products.length === 0) {
    for (const product of PRODUCTS) {
      await repository.createProduct(product);
    }
  }
}

async function initDatabase() {
  const repository = createRepository();
  migrate(repository);
  await seed(repository);
  return repository;
}

module.exports = { initDatabase, createRepository };
