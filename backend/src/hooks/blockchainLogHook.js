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

async function appendAuditLog(sequelize, { model, instance, action, transaction }) {
  if (process.env.SKIP_BLOCKCHAIN_AUDIT === 'true') {
    return null;
  }

  const BlockchainLog = sequelize.models.BlockchainLog;
  if (!BlockchainLog) return null;

  const tableName =
    typeof model.getTableName === 'function' ? String(model.getTableName()) : model.name.toLowerCase();
  const recordId = Number(instance?.id ?? instance?.dataValues?.id ?? 0);
  const dataSnapshot = sanitizeSnapshot(instance);

  // Serialize chain linkage by locking the latest row inside the active transaction when present
  const latestLog = await BlockchainLog.findOne({
    attributes: ['id', 'hash'],
    order: [['id', 'DESC']],
    transaction,
    ...(transaction ? { lock: transaction.LOCK.UPDATE } : {}),
    raw: true,
  });

  const previousHash = latestLog ? normalizeBytes32Hash(latestLog.hash) : GENESIS_HASH;
  const hash = computeAuditHash({
    tableName,
    recordId,
    action,
    dataSnapshot,
    previousHash,
  });

  return BlockchainLog.create(
    {
      tableName,
      recordId,
      action,
      dataSnapshot: stableStringify(dataSnapshot),
      hash,
      previousHash,
      syncStatus: 'PENDING',
    },
    {
      transaction,
      hooks: false,
    }
  );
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
