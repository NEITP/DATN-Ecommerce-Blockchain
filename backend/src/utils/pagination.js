'use strict';

function parsePagination(query = {}, { defaultLimit = null, maxLimit = 100 } = {}) {
  const result = {};

  if (query.limit !== undefined && query.limit !== '' && query.limit !== 'undefined' && query.limit !== 'null') {
    const parsedLimit = Number.parseInt(query.limit, 10);
    if (Number.isFinite(parsedLimit) && parsedLimit > 0) {
      result.limit = Math.min(parsedLimit, maxLimit);
    }
  } else if (defaultLimit !== null) {
    result.limit = defaultLimit;
  }

  if (query.offset !== undefined && query.offset !== '' && query.offset !== 'undefined' && query.offset !== 'null') {
    const parsedOffset = Number.parseInt(query.offset, 10);
    if (Number.isFinite(parsedOffset) && parsedOffset >= 0) {
      result.offset = parsedOffset;
    }
  } else if (result.limit !== undefined) {
    result.offset = 0;
  }

  return result;
}

function cleanKeyword(keyword) {
  if (typeof keyword !== 'string') return '';
  const trimmed = keyword.trim();
  if (!trimmed || trimmed === 'undefined' || trimmed === 'null') return '';
  return trimmed;
}

function parsePositiveInt(val) {
  const parsed = Number.parseInt(val, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return parsed;
}

module.exports = {
  parsePagination,
  cleanKeyword,
  parsePositiveInt,
};
