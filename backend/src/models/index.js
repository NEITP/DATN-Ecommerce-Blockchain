'use strict';

const fs = require('fs');
const path = require('path');
const { sequelize, Sequelize } = require('../config/database');
const { registerBlockchainLogHooks } = require('../hooks/blockchainLogHook');

const basename = path.basename(__filename);
const db = {};

fs.readdirSync(__dirname)
  .filter((file) => file.indexOf('.') !== 0 && file !== basename && file.endsWith('.js'))
  .forEach((file) => {
    const defineModel = require(path.join(__dirname, file));
    const model = defineModel(sequelize, Sequelize.DataTypes);
    db[model.name] = model;
  });

Object.keys(db).forEach((modelName) => {
  if (typeof db[modelName].associate === 'function') {
    db[modelName].associate(db);
  }
});

// Register selective, hash-chained audit hooks on business-critical models
registerBlockchainLogHooks(sequelize);

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
