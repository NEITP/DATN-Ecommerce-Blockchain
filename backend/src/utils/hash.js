'use strict';

const crypto = require('crypto');

const GENESIS_HASH = '0x' + '0'.repeat(64);

const ACTION_ENUM = Object.freeze({
  create: 0,
  update: 1,
  delete: 2,
});

const ACTION_NAMES = Object.freeze(['create', 'update', 'delete']);

/**
 * Deterministic canonical JSON serialization:
 * - Object keys sorted lexicographically at every depth
 * - Dates normalized to ISO-8601 UTC strings
 * - BigInt serialized as decimal strings
 * - Buffers serialized as base64 strings
 * - `undefined` object properties omitted (matching JSON.stringify)
 */
function canonicalize(value) {
  if (value === null || value === undefined) {
    return value;
  }
  if (typeof value === 'bigint') {
    return value.toString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (Buffer.isBuffer(value)) {
    return value.toString('base64');
  }
  if (Array.isArray(value)) {
    return value.map((item) => (item === undefined ? null : canonicalize(item)));
  }
  if (typeof value === 'object') {
    if (typeof value.toJSON === 'function' && !(value instanceof Date)) {
      return canonicalize(value.toJSON());
    }
    const sorted = {};
    const keys = Object.keys(value).sort();
    for (const key of keys) {
      const v = value[key];
      if (v !== undefined && typeof v !== 'function' && typeof v !== 'symbol') {
        sorted[key] = canonicalize(v);
      }
    }
    return sorted;
  }
  return value;
}

function stableStringify(value) {
  return JSON.stringify(canonicalize(value));
}

function normalizeBytes32Hash(hash) {
  if (!hash || typeof hash !== 'string') return GENESIS_HASH;
  const trimmed = hash.trim().toLowerCase();
  if (/^0x[0-9a-f]{64}$/.test(trimmed)) return trimmed;
  if (/^[0-9a-f]{64}$/.test(trimmed)) return '0x' + trimmed;
  return GENESIS_HASH;
}

/**
 * Computes a deterministic 0x-prefixed bytes32 SHA-256 hash chaining
 * (tableName, recordId, action, dataSnapshot, previousHash).
 */
function computeAuditHash({ tableName, recordId, action, dataSnapshot, previousHash = GENESIS_HASH }) {
  if (!tableName) {
    throw new Error('computeAuditHash requires tableName');
  }
  const normalizedAction = String(action || '').toLowerCase();
  if (!(normalizedAction in ACTION_ENUM)) {
    throw new Error(`Invalid audit action: ${action}`);
  }

  let parsedSnapshot = dataSnapshot;
  if (typeof dataSnapshot === 'string') {
    try {
      parsedSnapshot = JSON.parse(dataSnapshot);
    } catch {
      parsedSnapshot = dataSnapshot;
    }
  }

  const canonicalPayload = stableStringify({
    tableName: String(tableName),
    recordId: Number(recordId) || 0,
    action: normalizedAction,
    dataSnapshot: parsedSnapshot ?? null,
    previousHash: normalizeBytes32Hash(previousHash),
  });

  const digest = crypto.createHash('sha256').update(canonicalPayload, 'utf8').digest('hex');
  return '0x' + digest;
}

function actionToEnum(action) {
  const key = String(action || '').toLowerCase();
  if (!(key in ACTION_ENUM)) {
    throw new Error(`Unsupported BlockchainLog action: ${action}`);
  }
  return ACTION_ENUM[key];
}

function enumToAction(enumVal) {
  const idx = Number(enumVal);
  return ACTION_NAMES[idx] || 'unknown';
}

module.exports = {
  GENESIS_HASH,
  ACTION_ENUM,
  ACTION_NAMES,
  stableStringify,
  normalizeBytes32Hash,
  computeAuditHash,
  actionToEnum,
  enumToAction,
};
