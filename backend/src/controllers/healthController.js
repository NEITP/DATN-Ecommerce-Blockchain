'use strict';

const { checkDatabaseHealth } = require('../config/database');
const { getBlockchainHealth } = require('../config/blockchain');

async function getHealth(_req, res, next) {
  try {
    const [dbHealth, blockchainHealth] = await Promise.all([
      checkDatabaseHealth(),
      getBlockchainHealth(),
    ]);

    return res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      db: dbHealth,
      blockchain: blockchainHealth,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getHealth,
};
