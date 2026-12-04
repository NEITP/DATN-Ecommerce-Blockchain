'use strict';

const { Op } = require('sequelize');
const db = require('../models');

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

const cache = {
  builtAt: 0,
  isBuilding: false,
  // Map<productId, Map<userId, rating>>
  itemUserRatings: new Map(),
  // Map<userId, Map<productId, rating>>
  userItemRatings: new Map(),
  // Map<productId, Array<{ productId, similarity }>>
  itemSimilarities: new Map(),
  // Popularity / average rating fallback list of productIds
  topProductIds: [],
};

function cosineSimilarity(mapA, mapB) {
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const [userId, ratingA] of mapA.entries()) {
    normA += ratingA * ratingA;
    if (mapB.has(userId)) {
      dot += ratingA * mapB.get(userId);
    }
  }
  if (dot === 0) return 0;

  for (const ratingB of mapB.values()) {
    normB += ratingB * ratingB;
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

/**
 * Rebuilds item-based collaborative filtering similarity matrix in memory.
 * Runs asynchronously and caches results for CACHE_TTL_MS so requests never stall.
 */
async function rebuildModel() {
  if (cache.isBuilding) return;
  cache.isBuilding = true;

  try {
    const ratings = await db.Comment.findAll({
      attributes: ['productId', 'userId', 'star'],
      where: {
        productId: { [Op.not]: null },
        star: { [Op.gt]: 0 },
      },
      raw: true,
    });

    const itemUserRatings = new Map();
    const userItemRatings = new Map();
    const productStats = new Map();

    for (const row of ratings) {
      const pid = Number(row.productId);
      const uid = Number(row.userId);
      const star = Number(row.star);
      if (!pid || !uid || !Number.isFinite(star)) continue;

      if (!itemUserRatings.has(pid)) itemUserRatings.set(pid, new Map());
      itemUserRatings.get(pid).set(uid, star);

      if (!userItemRatings.has(uid)) userItemRatings.set(uid, new Map());
      userItemRatings.get(uid).set(pid, star);

      const st = productStats.get(pid) || { sum: 0, count: 0 };
      st.sum += star;
      st.count += 1;
      productStats.set(pid, st);
    }

    const productIds = Array.from(itemUserRatings.keys());
    const itemSimilarities = new Map();

    for (let i = 0; i < productIds.length; i++) {
      const pidA = productIds[i];
      const vecA = itemUserRatings.get(pidA);
      const neighbors = [];

      for (let j = 0; j < productIds.length; j++) {
        if (i === j) continue;
        const pidB = productIds[j];
        const sim = cosineSimilarity(vecA, itemUserRatings.get(pidB));
        if (sim > 0) {
          neighbors.push({ productId: pidB, similarity: sim });
        }
      }

      neighbors.sort((a, b) => b.similarity - a.similarity);
      itemSimilarities.set(pidA, neighbors.slice(0, 20));
    }

    const topProductIds = Array.from(productStats.entries())
      .map(([pid, st]) => ({
        pid,
        // Bayesian weighted average so 1-review items don't outrank well-reviewed items
        score: (st.sum + 3.5 * 2) / (st.count + 2),
      }))
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.pid);

    cache.itemUserRatings = itemUserRatings;
    cache.userItemRatings = userItemRatings;
    cache.itemSimilarities = itemSimilarities;
    cache.topProductIds = topProductIds;
    cache.builtAt = Date.now();
  } finally {
    cache.isBuilding = false;
  }
}

async function ensureFreshModel() {
  const isExpired = Date.now() - cache.builtAt > CACHE_TTL_MS;
  if (cache.builtAt === 0) {
    await rebuildModel();
  } else if (isExpired && !cache.isBuilding) {
    // Non-blocking background refresh
    rebuildModel().catch((err) => {
      console.error('[Recommender] Background refresh failed:', err.message);
    });
  }
}

/**
 * Returns recommended product IDs for a given userId using item-based CF
 * with graceful fallback to top-rated items.
 */
async function getRecommendedProductIds(userId, limit = 8) {
  await ensureFreshModel();

  const uid = Number(userId);
  const maxItems = Math.max(1, Math.min(Number(limit) || 8, 50));
  const userRatings = uid ? cache.userItemRatings.get(uid) : null;

  const candidateScores = new Map();
  const candidateWeights = new Map();

  if (userRatings && userRatings.size > 0) {
    for (const [ratedPid, rating] of userRatings.entries()) {
      const neighbors = cache.itemSimilarities.get(ratedPid) || [];
      for (const { productId: candidatePid, similarity } of neighbors) {
        if (userRatings.has(candidatePid)) continue;
        candidateScores.set(
          candidatePid,
          (candidateScores.get(candidatePid) || 0) + similarity * rating
        );
        candidateWeights.set(
          candidatePid,
          (candidateWeights.get(candidatePid) || 0) + similarity
        );
      }
    }
  }

  const predicted = [];
  for (const [pid, weightedSum] of candidateScores.entries()) {
    const weight = candidateWeights.get(pid) || 0;
    const predictedScore = weight > 0 ? weightedSum / weight : 0;
    if (predictedScore >= 3) {
      predicted.push({ pid, score: predictedScore });
    }
  }
  predicted.sort((a, b) => b.score - a.score);

  const selectedIds = [];
  const seen = new Set();

  for (const item of predicted) {
    if (selectedIds.length >= maxItems) break;
    selectedIds.push(item.pid);
    seen.add(item.pid);
  }

  for (const pid of cache.topProductIds) {
    if (selectedIds.length >= maxItems) break;
    if (!seen.has(pid)) {
      selectedIds.push(pid);
      seen.add(pid);
    }
  }

  return selectedIds;
}

function invalidateCache() {
  cache.builtAt = 0;
}

module.exports = {
  getRecommendedProductIds,
  rebuildModel,
  invalidateCache,
};
