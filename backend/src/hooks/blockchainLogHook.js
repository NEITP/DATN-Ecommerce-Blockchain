'use strict';

const {
  GENESIS_HASH,
  stableStringify,
  computeAuditHash,
  normalizeBytes32Hash,
} = require('../utils/hash');

const AUDITED_MODELS = new Set([
  'OrderProduct',
  'OrderDetail',
  'Receipt',
  'ReceiptDetail',
  'User',
  'Product',
  'ProductDetail',
  'ProductDetailSize',
  'Voucher',
  'TypeVoucher',
]);

const REDACTED_SNAPSHOT_FIELDS = new Set([
  'password',
  'usertoken',
  'verifyEmailToken',
  'verifyEmailExpiresAt',
  'resetPasswordToken',
  'resetPasswordExpiresAt',
]);

const IGNORED_UPDATE_ONLY_FIELDS = new Set(['view', 'updatedAt']);
const PENDING_AUDIT_ENTRIES = Symbol('pendingAuditEntries');

// Serializes hash-chain appends in-process so concurrent checkouts never trigger
// MySQL InnoDB supremum gap-lock deadlocks or fork previousHash links.
let auditChainQueue = Promise.resolve();

function enqueueAuditChain(task) {
  const next = auditChainQueue.then(task, task);
  auditChainQueue = next.catch(() => {});
  return next;
}

function sanitizeSnapshot(instance) {
  if (!instance) return {};
  const raw = typeof instance.get === 'function' ? instance.get({ plain: true }) : { ...instance };
  const cleaned = {};
  for (const [key, val] of Object.entries(raw)) {
    if (REDACTED_SNAPSHOT_FIELDS.has(key)) continue;
    // Avoid bloating audit snapshots with massive inline base64 blobs
    if (typeof val === 'string' && val.length > 4096) {
      cleaned[key] = `[TRUNCATED:${val.length}]`;
    } else if (Buffer.isBuffer(val)) {
      cleaned[key] = `[BUFFER:${val.length}]`;
    } else {
      cleaned[key] = val;
    }
  }
  return cleaned;
}

function shouldSkipUpdate(instance) {
  if (typeof instance.changed !== 'function') return false;
  const changedFields = instance.changed();
  if (!Array.isArray(changedFields) || changedFields.length === 0) {
    return true;
  }
  return changedFields.every((field) => IGNORED_UPDATE_ONLY_FIELDS.has(field));
}

function isRetryableLockError(err) {
  const code = err?.parent?.code || err?.original?.code || err?.code;
  const errno = err?.parent?.errno || err?.original?.errno;
  return code === 'ER_LOCK_DEADLOCK' || code === 'ER_LOCK_WAIT_TIMEOUT' || errno === 1213 || errno === 1205;
}

async function flushAuditEntries(sequelize, entries) {
  if (!entries.length || process.env.SKIP_BLOCKCHAIN_AUDIT === 'true') {
    return [];
  }
  const BlockchainLog = sequelize.models.BlockchainLog;
  if (!BlockchainLog) return [];

  return enqueueAuditChain(async () => {
    const runAppend = async (auditTx) => {
      const latestLog = await BlockchainLog.findOne({
        attributes: ['id', 'hash'],
        order: [['id', 'DESC']],
        transaction: auditTx,
        ...(auditTx ? { lock: auditTx.LOCK.UPDATE } : {}),
        raw: true,
      });

      let previousHash = latestLog ? normalizeBytes32Hash(latestLog.hash) : GENESIS_HASH;
      const rows = [];
      for (const entry of entries) {
        const hash = computeAuditHash({
          tableName: entry.tableName,
          recordId: entry.recordId,
          action: entry.action,
          dataSnapshot: entry.dataSnapshot,
          previousHash,
        });
        rows.push({
          tableName: entry.tableName,
          recordId: entry.recordId,
          action: entry.action,
          dataSnapshot: stableStringify(entry.dataSnapshot),
          hash,
          previousHash,
          syncStatus: 'PENDING',
        });
        previousHash = hash;
      }

      if (rows.length === 1) {
        const created = await BlockchainLog.create(rows[0], {
          transaction: auditTx,
          hooks: false,
        });
        return [created];
      }
      return BlockchainLog.bulkCreate(rows, {
        transaction: auditTx,
        hooks: false,
      });
    };

    if (typeof sequelize.transaction !== 'function') {
      return runAppend(undefined);
    }

    // Retry only on cross-process InnoDB tail-lock deadlocks; recomputes previousHash fresh each attempt.
    const maxAttempts = 6;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        return await sequelize.transaction(runAppend);
      } catch (err) {
        if (!isRetryableLockError(err) || attempt === maxAttempts) {
          throw err;
        }
        await new Promise((resolve) => setTimeout(resolve, 10 + Math.floor(Math.random() * 25 * attempt)));
      }
    }
    return [];
  });
}

async function appendAuditLog(sequelize, { model, instance, action, transaction }) {
  if (process.env.SKIP_BLOCKCHAIN_AUDIT === 'true') {
    return null;
  }

  const BlockchainLog = sequelize.models.BlockchainLog;
  if (!BlockchainLog) return null;

  const entry = {
    tableName:
      typeof model.getTableName === 'function' ? String(model.getTableName()) : model.name.toLowerCase(),
    recordId: Number(instance?.id ?? instance?.dataValues?.id ?? 0),
    action,
    dataSnapshot: sanitizeSnapshot(instance),
  };

  // Defer hash-chain write until the business transaction commits so business locks
  // (e.g. ProductDetailSize) are released before touching blockchainlogs and rollbacks emit zero logs.
  if (transaction && typeof transaction.afterCommit === 'function') {
    if (!transaction[PENDING_AUDIT_ENTRIES]) {
      const buffer = [];
      transaction[PENDING_AUDIT_ENTRIES] = buffer;
      transaction.afterCommit(() => flushAuditEntries(sequelize, buffer));
    }
    transaction[PENDING_AUDIT_ENTRIES].push(entry);
    return null;
  }

  const created = await flushAuditEntries(sequelize, [entry]);
  return created[0] || null;
}

function registerBlockchainLogHooks(sequelize) {
  Object.values(sequelize.models).forEach((model) => {
    if (!AUDITED_MODELS.has(model.name)) {
      return;
    }

    model.addHook('afterCreate', 'blockchainAuditCreate', async (instance, options = {}) => {
      if (options.skipAudit) return;
      await appendAuditLog(sequelize, {
        model,
        instance,
        action: 'create',
        transaction: options.transaction,
      });
    });

    model.addHook('afterBulkCreate', 'blockchainAuditBulkCreate', async (instances, options = {}) => {
      if (options.skipAudit || !Array.isArray(instances)) return;
      for (const instance of instances) {
        await appendAuditLog(sequelize, {
          model,
          instance,
          action: 'create',
          transaction: options.transaction,
        });
      }
    });

    model.addHook('afterUpdate', 'blockchainAuditUpdate', async (instance, options = {}) => {
      if (options.skipAudit) return;
      if (shouldSkipUpdate(instance)) return;
      await appendAuditLog(sequelize, {
        model,
        instance,
        action: 'update',
        transaction: options.transaction,
      });
    });

    model.addHook('afterDestroy', 'blockchainAuditDestroy', async (instance, options = {}) => {
      if (options.skipAudit) return;
      await appendAuditLog(sequelize, {
        model,
        instance,
        action: 'delete',
        transaction: options.transaction,
      });
    });
  });
}

module.exports = {
  AUDITED_MODELS,
  REDACTED_SNAPSHOT_FIELDS,
  sanitizeSnapshot,
  shouldSkipUpdate,
  registerBlockchainLogHooks,
};
