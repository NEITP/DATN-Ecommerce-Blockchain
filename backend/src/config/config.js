'use strict';

require('dotenv').config();

function buildConfig(overrides = {}) {
  const host = overrides.host || process.env.DB_HOST || '127.0.0.1';
  const port = Number(overrides.port || process.env.DB_PORT || 3306);
  const database = overrides.database || process.env.DB_NAME || 'ecom';
  const username = overrides.username || process.env.DB_USER || '';
  const password = overrides.password !== undefined ? overrides.password : (process.env.DB_PASSWORD || '');
  const dialect = overrides.dialect || process.env.DB_DIALECT || 'mysql';

  return {
    username,
    password,
    database,
    host,
    port,
    dialect,
    logging: process.env.DB_LOGGING === 'true' ? console.log : false,
    timezone: '+07:00',
    define: {
      charset: 'utf8mb4',
      collate: 'utf8mb4_unicode_ci',
    },
    pool: {
      max: Number(process.env.DB_POOL_MAX) || 10,
      min: Number(process.env.DB_POOL_MIN) || 0,
      acquire: 30000,
      idle: 10000,
    },
    dialectOptions: {
      decimalNumbers: true,
    },
  };
}

module.exports = {
  development: buildConfig(),
  test: buildConfig({
    database: process.env.DB_NAME_TEST || process.env.DB_NAME || 'ecom_test',
  }),
  production: buildConfig(),
};
