'use strict';

const db = require('../models');
const {
  initBlockchain,
  getBlockchainContext,
  isBlockchainReady,
} = require('../config/blockchain');
const { actionToEnum, normalizeBytes32Hash } = require('../utils/hash');

let isSyncing = false;
let syncTimer = null;

function getBatchSize() {
  const configured = Number.parseInt(process.env.BLOCKCHAIN_SYNC_BATCH_SIZE || '50', 10);
  if (!Number.isFinite(configured) || configured <= 0) return 50;
  return Math.min(configured, 50); // Smart contract enforces max batch size 50
}

/**
 * Incrementally syncs PENDING BlockchainLog rows to the BlockchainLog smart contract.
 * Guarded by an in-process mutex so concurrent callers never double-submit.
 */
async function syncPendingLogs({ maxBatches = 1 } = {}) {
  if (isSyncing) {
    return {
      synced: 0,
      alreadyOnChain: 0,
      failed: 0,
      skipped: true,
      reason: 'Sync already in progress',
    };
  }

  isSyncing = true;
  let totalSynced = 0;
  let totalAlreadyOnChain = 0;
  let totalFailed = 0;
  const txHashes = [];

  try {
    if (!isBlockchainReady()) {
      await initBlockchain();
    }

    const ctx = getBlockchainContext();
    if (!isBlockchainReady() || !ctx.contract || !ctx.signer) {
      return {
        synced: 0,
        alreadyOnChain: 0,
        failed: 0,
        skipped: true,
        reason: ctx.lastError || 'Blockchain signer or contract not available',
      };
    }

    const batchSize = getBatchSize();

    for (let batchIdx = 0; batchIdx < maxBatches; batchIdx++) {
      const pendingLogs = await db.BlockchainLog.findAll({
        where: { syncStatus: 'PENDING' },
        order: [['id', 'ASC']],
        limit: batchSize,
        raw: false,
      });

      if (!pendingLogs || pendingLogs.length === 0) {
        break;
      }

      // Check which hashes already exist on-chain (idempotency after partial crashes)
      const existenceChecks = await Promise.all(
        pendingLogs.map(async (log) => {
          const dataHash = normalizeBytes32Hash(log.hash);
          const exists = await ctx.contract.hashExists(dataHash);
          return { log, dataHash, exists };
        })
      );

      const toSubmit = [];
      for (const item of existenceChecks) {
        if (item.exists) {
          const onChainId = await ctx.contract.hashToLogId(item.dataHash);
          item.log.onChainLogId = Number(onChainId);
          item.log.syncStatus = 'SYNCED';
          item.log.senderAddress = item.log.senderAddress || ctx.signerAddress;
          item.log.syncedAt = new Date();
          item.log.errorMessage = null;
          await item.log.save({ hooks: false });
          totalAlreadyOnChain++;
        } else {
          toSubmit.push(item);
        }
      }

      if (toSubmit.length === 0) {
        if (pendingLogs.length < batchSize) break;
        continue;
      }

      try {
        let tx;
        if (toSubmit.length === 1) {
          const { log, dataHash } = toSubmit[0];
          tx = await ctx.contract.addLog(
            log.tableName,
            BigInt(log.recordId || 0),
            actionToEnum(log.action),
            dataHash,
            normalizeBytes32Hash(log.previousHash)
          );
        } else {
          const tableNames = toSubmit.map(({ log }) => log.tableName);
          const recordIds = toSubmit.map(({ log }) => BigInt(log.recordId || 0));
          const actions = toSubmit.map(({ log }) => actionToEnum(log.action));
          const dataHashes = toSubmit.map(({ dataHash }) => dataHash);
          const previousHashes = toSubmit.map(({ log }) => normalizeBytes32Hash(log.previousHash));

          tx = await ctx.contract.addLogBatch(
            tableNames,
            recordIds,
            actions,
            dataHashes,
            previousHashes
          );
        }

        const receipt = await tx.wait();
        txHashes.push(receipt.hash);

        // Extract LogAdded events to record exact onChainLogId per hash
        const hashToIdMap = new Map();
        for (const evLog of receipt.logs || []) {
          try {
            const parsed = ctx.contract.interface.parseLog(evLog);
            if (parsed && parsed.name === 'LogAdded') {
              const evHash = String(parsed.args.dataHash).toLowerCase();
              hashToIdMap.set(evHash, Number(parsed.args.logId));
            }
          } catch {
            // Non-matching log topic
          }
        }

        for (const { log, dataHash } of toSubmit) {
          const onChainLogId = hashToIdMap.has(dataHash.toLowerCase())
            ? hashToIdMap.get(dataHash.toLowerCase())
            : Number(await ctx.contract.hashToLogId(dataHash));

          log.txHash = receipt.hash;
          log.gasUsed = receipt.gasUsed.toString();
          log.gasPriceWei = receipt.gasPrice?.toString() ?? null;
          log.syncedAt = new Date();
          log.blockHash = receipt.blockHash;
          log.blockNumber = Number(receipt.blockNumber);
          log.onChainLogId = onChainLogId;
          log.senderAddress = ctx.signerAddress;
          log.syncStatus = 'SYNCED';
          log.errorMessage = null;
          await log.save({ hooks: false });
          totalSynced++;
        }
      } catch (txError) {
        const message = String(txError?.shortMessage || txError?.message || txError);
        const isPermanentRevert =
          message.includes('invalid tableName') ||
          message.includes('empty dataHash') ||
          message.includes('invalid batch size');

        if (!isPermanentRevert) ctx.connected = false;
        for (const { log } of toSubmit) {
          if (log.syncStatus === 'SYNCED') continue;
          log.errorMessage = message.slice(0, 1000);
          if (isPermanentRevert) {
            log.syncStatus = 'FAILED';
          }
          await log.save({ hooks: false });
          totalFailed++;
        }
        break;
      }

      if (pendingLogs.length < batchSize) {
        break;
      }
    }

    return {
      synced: totalSynced,
      alreadyOnChain: totalAlreadyOnChain,
      failed: totalFailed,
      skipped: false,
      txHashes,
    };
  } catch (error) {
    // An RPC failure during the existence check must not discard the queue.
    if (!error.name?.startsWith('Sequelize')) getBlockchainContext().connected = false;
    throw error;
  } finally {
    isSyncing = false;
  }
}

function startSyncScheduler() {
  if (syncTimer || process.env.BLOCKCHAIN_ENABLED === 'false') {
    return;
  }
  const intervalMs = Math.max(5000, Number(process.env.BLOCKCHAIN_SYNC_INTERVAL_MS) || 30000);
  syncTimer = setInterval(() => {
    syncPendingLogs({ maxBatches: 2 }).catch((err) => {
      console.error('[BlockchainSyncWorker] Periodic sync error:', err.message);
    });
  }, intervalMs);

  if (typeof syncTimer.unref === 'function') {
    syncTimer.unref();
  }
}

function stopSyncScheduler() {
  if (syncTimer) {
    clearInterval(syncTimer);
    syncTimer = null;
  }
}

module.exports = {
  syncPendingLogs,
  startSyncScheduler,
  stopSyncScheduler,
};
