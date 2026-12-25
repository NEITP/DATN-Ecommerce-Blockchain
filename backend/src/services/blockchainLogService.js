'use strict';

const { Op } = require('sequelize');
const db = require('../models');
const {
  initBlockchain,
  getBlockchainContext,
  isBlockchainReady,
} = require('../config/blockchain');
const { syncPendingLogs } = require('../workers/blockchainSyncWorker');
const {
  GENESIS_HASH,
  computeAuditHash,
  enumToAction,
  normalizeBytes32Hash,
} = require('../utils/hash');
const { parsePagination, cleanKeyword } = require('../utils/pagination');

async function getAllBlockchainLog(query = {}) {
  const pagination = parsePagination(query, { defaultLimit: 20, maxLimit: 100 });
  const keyword = cleanKeyword(query.keyword);

  const where = {};
  if (keyword) {
    where[Op.or] = [
      { tableName: { [Op.substring]: keyword } },
      { action: { [Op.substring]: keyword } },
      { hash: { [Op.substring]: keyword } },
      { txHash: { [Op.substring]: keyword } },
      { syncStatus: { [Op.substring]: keyword } },
    ];
  }

  const result = await db.BlockchainLog.findAndCountAll({
    attributes: [
      'id',
      'tableName',
      'recordId',
      'action',
      'hash',
      'previousHash',
      'txHash',
      'blockHash',
      'blockNumber',
      'onChainLogId',
      'senderAddress',
      'syncStatus',
      'errorMessage',
      'createdAt',
      'updatedAt',
    ],
    where,
    order: [['id', 'DESC']],
    ...pagination,
    raw: true,
  });

  return {
    errCode: 0,
    errMessage: 'OK',
    data: result.rows,
    count: result.count,
    meta: {
      total: result.count,
      limit: pagination.limit,
      offset: pagination.offset,
    },
  };
}

async function getAllBlockchainLogLC(query = {}) {
  if (!isBlockchainReady()) {
    await initBlockchain();
  }

  const ctx = getBlockchainContext();
  if (!isBlockchainReady() || !ctx.contract) {
    return {
      httpStatus: 503,
      errCode: 503,
      errMessage: ctx.lastError || 'Blockchain node or smart contract is unavailable',
      data: [],
      count: 0,
    };
  }

  const pagination = parsePagination(query, { defaultLimit: 20, maxLimit: 100 });
  const offset = pagination.offset || 0;
  const limit = pagination.limit || 20;
  const keyword = cleanKeyword(query.keyword).toLowerCase();

  const totalBigInt = await ctx.contract.getLogCount();
  const totalCount = Number(totalBigInt);

  if (totalCount === 0 || offset >= totalCount) {
    return {
      errCode: 0,
      errMessage: 'OK',
      data: [],
      count: totalCount,
      meta: { total: totalCount, limit, offset },
    };
  }

  const rawEntries = await ctx.contract.getLogs(BigInt(offset), BigInt(limit));

  let items = rawEntries.map((entry, idx) => {
    const onChainLogId = offset + idx;
    const actionName = enumToAction(entry.action);
    const tsNumber = Number(entry.timestamp);
    return {
      logId: onChainLogId,
      tableName: entry.tableName,
      recordId: Number(entry.recordId),
      action: actionName,
      hash: entry.dataHash,
      dataHash: entry.dataHash,
      previousHash: entry.previousHash,
      senderAddress: entry.sender,
      address: entry.sender,
      timestamp: tsNumber > 0 ? new Date(tsNumber * 1000).toISOString() : null,
    };
  });

  // Enrich with txHash & blockHash from MySQL cache when available (no full-chain getPastEvents scan!)
  const hashes = items.map((i) => i.hash);
  if (hashes.length > 0) {
    const dbRows = await db.BlockchainLog.findAll({
      attributes: ['hash', 'txHash', 'blockHash', 'blockNumber'],
      where: { hash: { [Op.in]: hashes } },
      raw: true,
    });
    const txMap = new Map(dbRows.map((r) => [String(r.hash).toLowerCase(), r]));
    items = items.map((item) => {
      const matched = txMap.get(String(item.hash).toLowerCase());
      return {
        ...item,
        txHash: matched?.txHash || null,
        transactionHash: matched?.txHash || null,
        blockHash: matched?.blockHash || null,
        blockNumber: matched?.blockNumber ?? null,
      };
    });
  }

  if (keyword) {
    items = items.filter(
      (item) =>
        String(item.tableName).toLowerCase().includes(keyword) ||
        String(item.action).toLowerCase().includes(keyword) ||
        String(item.hash).toLowerCase().includes(keyword) ||
        String(item.senderAddress || '').toLowerCase().includes(keyword)
    );
  }

  return {
    errCode: 0,
    errMessage: 'OK',
    data: items,
    count: totalCount,
    meta: {
      total: totalCount,
      limit,
      offset,
    },
  };
}

async function triggerBlockchainSync() {
  const result = await syncPendingLogs({ maxBatches: 5 });
  return {
    errCode: 0,
    errMessage: result.skipped ? result.reason : 'OK',
    data: result,
  };
}

async function verifyBlockchainLogById(id) {
  const logId = Number.parseInt(id, 10);
  if (!Number.isFinite(logId) || logId <= 0) {
    return {
      httpStatus: 400,
      errCode: 1,
      errMessage: 'Invalid log id!',
    };
  }

  const log = await db.BlockchainLog.findOne({ where: { id: logId }, raw: true });
  if (!log) {
    return {
      httpStatus: 404,
      errCode: 2,
      errMessage: 'BlockchainLog record not found!',
    };
  }

  let parsedSnapshot = null;
  try {
    parsedSnapshot = log.dataSnapshot ? JSON.parse(log.dataSnapshot) : null;
  } catch {
    parsedSnapshot = log.dataSnapshot;
  }

  const recomputedHash = computeAuditHash({
    tableName: log.tableName,
    recordId: log.recordId,
    action: log.action,
    dataSnapshot: parsedSnapshot,
    previousHash: log.previousHash,
  });

  const dbHashMatch = recomputedHash.toLowerCase() === normalizeBytes32Hash(log.hash).toLowerCase();

  // Verify hash-chain continuity against the immediately preceding log record
  const prevLog = await db.BlockchainLog.findOne({
    attributes: ['id', 'hash'],
    where: { id: { [Op.lt]: log.id } },
    order: [['id', 'DESC']],
    raw: true,
  });
  const expectedPrevHash = prevLog ? normalizeBytes32Hash(prevLog.hash) : GENESIS_HASH;
  const chainLinkValid =
    normalizeBytes32Hash(log.previousHash).toLowerCase() === expectedPrevHash.toLowerCase();

  // Verify on-chain if blockchain is reachable
  let onChainChecked = false;
  let onChainVerified = null;
  let onChainError = null;

  if (!isBlockchainReady()) {
    await initBlockchain();
  }
  const ctx = getBlockchainContext();
  if (isBlockchainReady() && ctx.contract) {
    try {
      if (log.onChainLogId !== null && log.onChainLogId !== undefined) {
        onChainChecked = true;
        onChainVerified = Boolean(await ctx.contract.verifyHash(BigInt(log.onChainLogId), recomputedHash));
      } else {
        onChainChecked = true;
        onChainVerified = Boolean(await ctx.contract.hashExists(recomputedHash));
      }
    } catch (err) {
      onChainError = err.message;
    }
  } else {
    onChainError = ctx.lastError || 'Blockchain unavailable';
  }

  const verified = dbHashMatch && chainLinkValid && onChainVerified === true;
  const mismatch = !dbHashMatch || !chainLinkValid ||
    (log.syncStatus === 'SYNCED' && onChainVerified === false);
  const verdict = verified ? 'VERIFIED' : mismatch ? 'MISMATCH' : 'UNCONFIRMED';

  return {
    errCode: 0,
    errMessage: 'OK',
    data: {
      id: log.id,
      tableName: log.tableName,
      recordId: log.recordId,
      action: log.action,
      syncStatus: log.syncStatus,
      storedHash: log.hash,
      recomputedHash,
      previousHash: log.previousHash,
      expectedPreviousHash: expectedPrevHash,
      dbHashMatch,
      chainLinkValid,
      onChainLogId: log.onChainLogId,
      txHash: log.txHash,
      blockHash: log.blockHash,
      blockNumber: log.blockNumber,
      onChainChecked,
      onChainVerified,
      onChainError,
      verified,
      verdict,
    },
  };
}

module.exports = {
  getAllBlockchainLog,
  getAllBlockchainLogLC,
  triggerBlockchainSync,
  verifyBlockchainLogById,
};
