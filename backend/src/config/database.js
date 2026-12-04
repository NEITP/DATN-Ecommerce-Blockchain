'use strict';

const { Sequelize } = require('sequelize');
const allConfigs = require('./config');

const env = process.env.NODE_ENV || 'development';
const dbConfig = allConfigs[env] || allConfigs.development;

let sequelize;
if (process.env.DATABASE_URL) {
  sequelize = new Sequelize(process.env.DATABASE_URL, {
    dialect: dbConfig.dialect,
    logging: dbConfig.logging,
    timezone: dbConfig.timezone,
    pool: dbConfig.pool,
    define: dbConfig.define,
    dialectOptions: dbConfig.dialectOptions,
  });
} else {
  sequelize = new Sequelize(
    dbConfig.database,
    dbConfig.username,
    dbConfig.password,
    dbConfig
  );
}

async function connectDB() {
  await sequelize.authenticate();
  return true;
}

async function checkDatabaseHealth() {
  try {
    await sequelize.authenticate();
    return { connected: true, status: 'up' };
  } catch (error) {
    return {
      connected: false,
      status: 'down',
      error: process.env.NODE_ENV === 'production' ? 'Database unreachable' : error.message,
    };
  }
}

module.exports = {
  sequelize,
  Sequelize,
  connectDB,
  checkDatabaseHealth,
};
