'use strict';
const { QueryTypes, Op } = require('sequelize');
const db = require('../models');
const { getBlockchainHealth } = require('../config/blockchain');

async function overview() {
  const [health, [summary], [fees]] = await Promise.all([
    getBlockchainHealth(),
    db.sequelize.query(`
      SELECT COUNT(CASE WHEN syncStatus = 'PENDING' THEN 1 END) AS pending,
        COUNT(CASE WHEN syncStatus = 'FAILED' THEN 1 END) AS failed,
        COUNT(CASE WHEN syncStatus = 'SYNCED' THEN 1 END) AS synced,
        COUNT(CASE WHEN syncedAt >= NOW(3) - INTERVAL 60 SECOND THEN 1 END) AS lastMinute,
        AVG(GREATEST(0, TIMESTAMPDIFF(MICROSECOND, createdAt, syncedAt))) / 1000000 AS avgSeconds
      FROM blockchainlogs`, { type: QueryTypes.SELECT }),
    db.sequelize.query(`
      SELECT COUNT(*) AS measuredTransactions, CAST(SUM(gas) AS CHAR) AS gasUsed,
        CASE WHEN COUNT(price) = COUNT(*) THEN CAST(SUM(gas * price) AS CHAR) END AS feeWei
      FROM (
        SELECT txHash, MAX(gasUsed) AS gas, MAX(gasPriceWei) AS price
        FROM blockchainlogs
        WHERE syncStatus = 'SYNCED' AND txHash IS NOT NULL AND gasUsed IS NOT NULL
        GROUP BY txHash
      ) AS receipts`, { type: QueryTypes.SELECT }),
  ]);
  const { enabled, connected, chainId, blockNumber, contractAddress } = health;
  return { errCode: 0, data: { enabled, connected, chainId, blockNumber, contractAddress, ...summary, ...fees } };
}

// Only project known status codes. Snapshots may also contain contact details and notes.
function statusFromSnapshot(snapshot) {
  try {
    const { statusId, paymentStatus } = JSON.parse(snapshot);
    return {
      statusId: /^S[3-8]$/.test(statusId) ? statusId : null,
      paymentStatus: ['UNPAID', 'PENDING', 'PAID', 'FAILED', 'REFUNDED'].includes(paymentStatus) ? paymentStatus : null,
    };
  } catch {
    return { statusId: null, paymentStatus: null };
  }
}

async function orderHistory(orderIds, { admin = false } = {}) {
  const result = new Map();
  if (!orderIds.length) return result;
  const logs = await db.BlockchainLog.findAll({
    attributes: ['recordId', 'createdAt', 'dataSnapshot',
      ...(admin ? ['id', 'action', 'syncStatus', 'txHash', 'blockNumber'] : [])],
    where: { tableName: 'orderproducts', recordId: { [Op.in]: orderIds } },
    order: [['id', 'ASC']], raw: true,
  });
  for (const { dataSnapshot, recordId, ...fields } of logs) {
    const history = result.get(recordId) || [];
    const status = statusFromSnapshot(dataSnapshot);
    if (!admin && (!status.statusId || status.statusId === history.at(-1)?.statusId)) continue;
    history.push(admin ? { ...fields, ...status } : { statusId: status.statusId, createdAt: fields.createdAt });
    result.set(recordId, history);
  }
  return result;
}

async function timeline(id) {
  const orderId = Number(id);
  if (!Number.isSafeInteger(orderId) || orderId <= 0) {
    return { httpStatus: 400, errCode: 1, errMessage: 'Invalid order ID' };
  }
  const histories = await orderHistory([orderId], { admin: true });
  return { errCode: 0, data: histories.get(orderId) || [] };
}

module.exports = { overview, timeline, orderHistory };
