'use strict';

const { Op, QueryTypes } = require('sequelize');
const db = require('../models');

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const SHRINKAGE_K = 3;
const RECENCY_HALF_LIFE_DAYS = 90;

const cache = {
  builtAt: 0,
  isBuilding: false,
  model: null,
};

function cosineSimilarity(mapA, mapB) {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  let coCount = 0;

  for (const [key, valA] of mapA.entries()) {
    normA += valA * valA;
    if (mapB.has(key)) {
      const valB = mapB.get(key);
      dot += valA * valB;
      if (valA > 0 && valB > 0) coCount += 1;
    }
  }
  if (dot <= 0) return { cosine: 0, coCount: 0 };

  for (const valB of mapB.values()) {
    normB += valB * valB;
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return { cosine: denom > 0 ? dot / denom : 0, coCount };
}

function logPrice(price) {
  const numeric = Number(price) || 0;
  return numeric > 0 ? Math.log10(numeric + 1) : 0;
}

function contentSimilarity(prodA, prodB) {
  if (!prodA || !prodB) return 0;
  let score = 0;
  if (prodA.categoryId && prodA.categoryId === prodB.categoryId) score += 0.55;
  if (prodA.brandId && prodA.brandId === prodB.brandId) score += 0.30;
  const lpA = logPrice(prodA.price);
  const lpB = logPrice(prodB.price);
  if (lpA > 0 && lpB > 0) {
    const diff = Math.abs(lpA - lpB);
    score += 0.15 * Math.max(0, 1 - diff / 0.6);
  }
  return score;
}

/**
 * Builds both the legacy ratings-only baseline structures and the upgraded
 * hybrid (implicit purchases + explicit ratings + shrinkage item-CF + content + popularity) model.
 */
function buildHybridModel({ products = [], ratings = [], purchases = [], nowMs = Date.now() } = {}) {
  const productMeta = new Map();
  let maxView = 1;
  for (const prod of products) {
    const pid = Number(prod.id);
    if (!pid) continue;
    const view = Math.max(0, Number(prod.view) || 0);
    if (view > maxView) maxView = view;
    productMeta.set(pid, {
      id: pid,
      categoryId: prod.categoryId || null,
      brandId: prod.brandId || null,
      view,
      price: Number(prod.price) || 0,
    });
  }

  // Legacy ratings-only structures
  const baselineItemRatings = new Map();
  const baselineUserRatings = new Map();
  const ratingStats = new Map();

  // Hybrid user-item preference structures
  const itemUserPref = new Map();
  const userItemPref = new Map();
  const userInteracted = new Map();
  const purchaseCounts = new Map();

  const ensureProductKnown = (pid) => {
    if (!productMeta.has(pid)) {
      productMeta.set(pid, { id: pid, categoryId: null, brandId: null, view: 0, price: 0 });
    }
  };

  for (const row of ratings) {
    const pid = Number(row.productId);
    const uid = Number(row.userId);
    const star = Number(row.star);
    if (!pid || !uid || !Number.isFinite(star) || star <= 0) continue;
    ensureProductKnown(pid);

    if (!baselineItemRatings.has(pid)) baselineItemRatings.set(pid, new Map());
    baselineItemRatings.get(pid).set(uid, star);
    if (!baselineUserRatings.has(uid)) baselineUserRatings.set(uid, new Map());
    baselineUserRatings.get(uid).set(pid, star);

    const st = ratingStats.get(pid) || { sum: 0, count: 0 };
    st.sum += star;
    st.count += 1;
    ratingStats.set(pid, st);

    // Centered explicit preference: 5->1.0, 4->0.65, 3->0.25, 2->-0.25, 1->-0.65
    const pref = star >= 3 ? (star - 2.2) / 2.8 : (star - 2.5) / 2.3;
    if (!userItemPref.has(uid)) userItemPref.set(uid, new Map());
    userItemPref.get(uid).set(pid, pref);
    if (!userInteracted.has(uid)) userInteracted.set(uid, new Set());
    userInteracted.get(uid).add(pid);
  }

  for (const row of purchases) {
    const pid = Number(row.productId);
    const uid = Number(row.userId);
    const qty = Math.max(1, Number(row.quantity) || 1);
    if (!pid || !uid) continue;
    ensureProductKnown(pid);

    const purchasedAt = row.purchasedAt ? new Date(row.purchasedAt).getTime() : nowMs;
    const ageDays = Math.max(0, (nowMs - (Number.isFinite(purchasedAt) ? purchasedAt : nowMs)) / 86400000);
    const decay = Math.pow(0.5, ageDays / RECENCY_HALF_LIFE_DAYS);
    const implicitSignal = Math.min(1.0, (0.72 + 0.08 * Math.log2(qty + 1)) * (0.55 + 0.45 * decay));

    purchaseCounts.set(pid, (purchaseCounts.get(pid) || 0) + qty);
    if (!userInteracted.has(uid)) userInteracted.set(uid, new Set());
    userInteracted.get(uid).add(pid);

    if (!userItemPref.has(uid)) userItemPref.set(uid, new Map());
    const userMap = userItemPref.get(uid);
    if (userMap.has(pid)) {
      const explicit = userMap.get(pid);
      // If user explicitly rated poorly, respect negative signal; otherwise reinforce
      userMap.set(pid, explicit < 0 ? explicit : Math.min(1.15, 0.65 * explicit + 0.50 * implicitSignal));
    } else {
      userMap.set(pid, implicitSignal);
    }
  }

  // Build transposed item -> user preference map
  for (const [uid, items] of userItemPref.entries()) {
    for (const [pid, pref] of items.entries()) {
      if (!itemUserPref.has(pid)) itemUserPref.set(pid, new Map());
      itemUserPref.get(pid).set(uid, pref);
    }
  }

  // Legacy unshrunk item-item cosine similarity (ratings only)
  const baselineIds = Array.from(baselineItemRatings.keys());
  const baselineSimilarities = new Map();
  for (let i = 0; i < baselineIds.length; i += 1) {
    const pidA = baselineIds[i];
    const vecA = baselineItemRatings.get(pidA);
    const neighbors = [];
    for (let j = 0; j < baselineIds.length; j += 1) {
      if (i === j) continue;
      const pidB = baselineIds[j];
      const { cosine } = cosineSimilarity(vecA, baselineItemRatings.get(pidB));
      if (cosine > 0) neighbors.push({ productId: pidB, similarity: cosine });
    }
    neighbors.sort((a, b) => b.similarity - a.similarity);
    baselineSimilarities.set(pidA, neighbors.slice(0, 20));
  }

  // Upgraded shrinkage-adjusted item-item cosine similarity (purchases + ratings)
  const hybridIds = Array.from(itemUserPref.keys());
  const hybridSimilarities = new Map();
  for (let i = 0; i < hybridIds.length; i += 1) {
    const pidA = hybridIds[i];
    const vecA = itemUserPref.get(pidA);
    const neighbors = [];
    for (let j = 0; j < hybridIds.length; j += 1) {
      if (i === j) continue;
      const pidB = hybridIds[j];
      const { cosine, coCount } = cosineSimilarity(vecA, itemUserPref.get(pidB));
      if (cosine > 0 && coCount > 0) {
        const shrunk = cosine * (coCount / (coCount + SHRINKAGE_K));
        neighbors.push({ productId: pidB, similarity: shrunk, coCount });
      }
    }
    neighbors.sort((a, b) => b.similarity - a.similarity);
    hybridSimilarities.set(pidA, neighbors.slice(0, 25));
  }

  // User content affinity profiles (category, brand, average log-price)
  const userProfiles = new Map();
  for (const [uid, items] of userItemPref.entries()) {
    const catWeights = new Map();
    const brandWeights = new Map();
    let totalWeight = 0;
    let weightedLogPrice = 0;
    let priceWeight = 0;

    for (const [pid, pref] of items.entries()) {
      if (pref <= 0) continue;
      const meta = productMeta.get(pid);
      if (!meta) continue;
      totalWeight += pref;
      if (meta.categoryId) {
        catWeights.set(meta.categoryId, (catWeights.get(meta.categoryId) || 0) + pref);
      }
      if (meta.brandId) {
        brandWeights.set(meta.brandId, (brandWeights.get(meta.brandId) || 0) + pref);
      }
      const lp = logPrice(meta.price);
      if (lp > 0) {
        weightedLogPrice += lp * pref;
        priceWeight += pref;
      }
    }

    if (totalWeight > 0) {
      for (const [k, v] of catWeights.entries()) catWeights.set(k, v / totalWeight);
      for (const [k, v] of brandWeights.entries()) brandWeights.set(k, v / totalWeight);
      userProfiles.set(uid, {
        categories: catWeights,
        brands: brandWeights,
        avgLogPrice: priceWeight > 0 ? weightedLogPrice / priceWeight : 0,
      });
    }
  }

  // Popularity & Bayesian rating priors
  const maxPurchases = Math.max(1, ...Array.from(purchaseCounts.values()));
  const popularityScores = new Map();
  for (const [pid, meta] of productMeta.entries()) {
    const st = ratingStats.get(pid) || { sum: 0, count: 0 };
    const bayesianRating = ((st.sum + 3.5 * 2) / (st.count + 2)) / 5;
    const purchaseNorm = Math.log1p(purchaseCounts.get(pid) || 0) / Math.log1p(maxPurchases);
    const viewNorm = Math.log1p(meta.view) / Math.log1p(maxView);
    popularityScores.set(pid, 0.45 * bayesianRating + 0.35 * purchaseNorm + 0.20 * viewNorm);
  }

  const baselineTopProductIds = Array.from(ratingStats.entries())
    .map(([pid, st]) => ({ pid, score: (st.sum + 3.5 * 2) / (st.count + 2) }))
    .sort((a, b) => b.score - a.score || a.pid - b.pid)
    .map((entry) => entry.pid);

  const hybridTopProductIds = Array.from(productMeta.keys()).sort(
    (a, b) => (popularityScores.get(b) || 0) - (popularityScores.get(a) || 0) || a - b
  );

  return {
    productMeta,
    baselineUserRatings,
    baselineSimilarities,
    baselineTopProductIds,
    userItemPref,
    userInteracted,
    hybridSimilarities,
    userProfiles,
    popularityScores,
    hybridTopProductIds,
  };
}

/**
 * Legacy ratings-only baseline recommendation function (used for evaluation comparison).
 */
function recommendBaseline(model, userId, limit = 8) {
  const uid = Number(userId);
  const maxItems = Math.max(1, Math.min(Number(limit) || 8, 50));
  const userRatings = uid ? model.baselineUserRatings.get(uid) : null;

  const candidateScores = new Map();
  const candidateWeights = new Map();

  if (userRatings && userRatings.size > 0) {
    for (const [ratedPid, rating] of userRatings.entries()) {
      const neighbors = model.baselineSimilarities.get(ratedPid) || [];
      for (const { productId: candidatePid, similarity } of neighbors) {
        if (userRatings.has(candidatePid)) continue;
        candidateScores.set(candidatePid, (candidateScores.get(candidatePid) || 0) + similarity * rating);
        candidateWeights.set(candidatePid, (candidateWeights.get(candidatePid) || 0) + similarity);
      }
    }
  }

  const predicted = [];
  for (const [pid, weightedSum] of candidateScores.entries()) {
    const weight = candidateWeights.get(pid) || 0;
    const score = weight > 0 ? weightedSum / weight : 0;
    if (score >= 3) predicted.push({ pid, score });
  }
  predicted.sort((a, b) => b.score - a.score || a.pid - b.pid);

  const selected = [];
  const seen = new Set();
  for (const item of predicted) {
    if (selected.length >= maxItems) break;
    selected.push(item.pid);
    seen.add(item.pid);
  }
  for (const pid of model.baselineTopProductIds) {
    if (selected.length >= maxItems) break;
    if (!seen.has(pid) && !(userRatings && userRatings.has(pid))) {
      selected.push(pid);
      seen.add(pid);
    }
  }
  return selected;
}

/**
 * Hybrid recommendation combining shrinkage item-CF (purchases + reviews),
 * content affinity (category + brand + price band), optional context product,
 * and Bayesian popularity prior.
 */
function recommendHybrid(model, userId, limit = 8, options = {}) {
  const uid = Number(userId) || 0;
  const maxItems = Math.max(1, Math.min(Number(limit) || 8, 50));
  const contextPid = Number(options.contextProductId) || 0;
  const contextMeta = contextPid ? model.productMeta.get(contextPid) : null;

  const userPrefs = uid ? model.userItemPref.get(uid) : null;
  const excluded = new Set(uid ? model.userInteracted.get(uid) || [] : []);
  if (contextPid) excluded.add(contextPid);

  const cfNumerator = new Map();
  const cfDenominator = new Map();
  if (userPrefs && userPrefs.size > 0) {
    for (const [srcPid, pref] of userPrefs.entries()) {
      if (pref <= 0) continue;
      const neighbors = model.hybridSimilarities.get(srcPid) || [];
      for (const { productId: candidatePid, similarity } of neighbors) {
        if (excluded.has(candidatePid)) continue;
        cfNumerator.set(candidatePid, (cfNumerator.get(candidatePid) || 0) + similarity * pref);
        cfDenominator.set(candidatePid, (cfDenominator.get(candidatePid) || 0) + Math.abs(similarity));
      }
    }
  }

  const contextNeighbors = new Map();
  if (contextPid) {
    for (const { productId, similarity } of model.hybridSimilarities.get(contextPid) || []) {
      contextNeighbors.set(productId, similarity);
    }
  }

  const profile = uid ? model.userProfiles.get(uid) : null;
  const hasUserHistory = Boolean(userPrefs && userPrefs.size > 0);
  const scored = [];

  for (const [pid, meta] of model.productMeta.entries()) {
    if (excluded.has(pid)) continue;

    // Damped CF score so higher cumulative neighbor support wins over single weak match
    const num = cfNumerator.get(pid) || 0;
    const den = cfDenominator.get(pid) || 0;
    const cfScore = den > 0 ? Math.min(1, num / (den + 0.35)) : 0;

    let contentScore = 0;
    if (profile) {
      const catAff = meta.categoryId ? profile.categories.get(meta.categoryId) || 0 : 0;
      const brandAff = meta.brandId ? profile.brands.get(meta.brandId) || 0 : 0;
      const lp = logPrice(meta.price);
      const priceAff =
        profile.avgLogPrice > 0 && lp > 0
          ? Math.max(0, 1 - Math.abs(lp - profile.avgLogPrice) / 0.6)
          : 0;
      contentScore = 0.55 * catAff + 0.30 * brandAff + 0.15 * priceAff;
    }

    let contextScore = 0;
    if (contextMeta) {
      const ctxCf = contextNeighbors.get(pid) || 0;
      const ctxContent = contentSimilarity(contextMeta, meta);
      contextScore = 0.45 * ctxCf + 0.55 * ctxContent;
    }

    const popScore = model.popularityScores.get(pid) || 0;

    let totalScore;
    if (hasUserHistory && contextMeta) {
      totalScore = 0.45 * cfScore + 0.28 * contentScore + 0.19 * contextScore + 0.08 * popScore;
    } else if (hasUserHistory) {
      totalScore = 0.54 * cfScore + 0.36 * contentScore + 0.10 * popScore;
    } else if (contextMeta) {
      totalScore = 0.85 * contextScore + 0.15 * popScore;
    } else {
      totalScore = popScore;
    }

    scored.push({ pid, score: totalScore });
  }

  scored.sort((a, b) => b.score - a.score || a.pid - b.pid);
  return scored.slice(0, maxItems).map((entry) => entry.pid);
}

/**
 * Offline top-K ranking evaluation comparing legacy ratings-only baseline against hybrid model.
 */
function evaluateModels({ products = [], ratings = [], purchases = [], holdout = new Map(), k = 8 } = {}) {
  const model = buildHybridModel({ products, ratings, purchases });
  const totalCatalog = Math.max(1, model.productMeta.size);

  const scoreStrategy = (recommendFn) => {
    let evaluatedUsers = 0;
    let sumPrecision = 0;
    let sumRecall = 0;
    let sumNdcg = 0;
    let sumHit = 0;
    let sumMrr = 0;
    const recommendedUnion = new Set();

    for (const [uid, relevantSet] of holdout.entries()) {
      if (!relevantSet || relevantSet.size === 0) continue;
      evaluatedUsers += 1;
      const recs = recommendFn(model, uid, k);
      for (const pid of recs) recommendedUnion.add(pid);

      let hits = 0;
      let dcg = 0;
      let firstHitRank = 0;

      for (let i = 0; i < recs.length; i += 1) {
        if (relevantSet.has(recs[i])) {
          hits += 1;
          dcg += 1 / Math.log2(i + 2);
          if (!firstHitRank) firstHitRank = i + 1;
        }
      }

      const idealHits = Math.min(k, relevantSet.size);
      let idcg = 0;
      for (let i = 0; i < idealHits; i += 1) {
        idcg += 1 / Math.log2(i + 2);
      }

      sumPrecision += hits / k;
      sumRecall += hits / relevantSet.size;
      sumNdcg += idcg > 0 ? dcg / idcg : 0;
      sumHit += hits > 0 ? 1 : 0;
      sumMrr += firstHitRank > 0 ? 1 / firstHitRank : 0;
    }

    const denom = Math.max(1, evaluatedUsers);
    const round4 = (n) => Math.round(n * 10000) / 10000;
    return {
      evaluatedUsers,
      precisionAtK: round4(sumPrecision / denom),
      recallAtK: round4(sumRecall / denom),
      ndcgAtK: round4(sumNdcg / denom),
      hitRateAtK: round4(sumHit / denom),
      mrrAtK: round4(sumMrr / denom),
      coverage: round4(recommendedUnion.size / totalCatalog),
    };
  };

  const baseline = scoreStrategy(recommendBaseline);
  const hybrid = scoreStrategy((m, uid, limit) => recommendHybrid(m, uid, limit));

  return {
    k,
    evaluatedUsers: hybrid.evaluatedUsers,
    catalogSize: model.productMeta.size,
    baseline,
    hybrid,
    delta: {
      precisionAtK: Math.round((hybrid.precisionAtK - baseline.precisionAtK) * 10000) / 10000,
      recallAtK: Math.round((hybrid.recallAtK - baseline.recallAtK) * 10000) / 10000,
      ndcgAtK: Math.round((hybrid.ndcgAtK - baseline.ndcgAtK) * 10000) / 10000,
      hitRateAtK: Math.round((hybrid.hitRateAtK - baseline.hitRateAtK) * 10000) / 10000,
      mrrAtK: Math.round((hybrid.mrrAtK - baseline.mrrAtK) * 10000) / 10000,
    },
  };
}

/**
 * Rebuilds the in-memory hybrid recommendation model from live MySQL tables.
 */
async function rebuildModel() {
  if (cache.isBuilding) return;
  cache.isBuilding = true;

  try {
    const [products, ratings, purchases] = await Promise.all([
      db.sequelize.query(
        `SELECT p.id, p.categoryId, p.brandId, p.view,
                COALESCE(MIN(NULLIF(pd.discountPrice, 0)), MIN(pd.originalPrice), 0) AS price
         FROM products p
         LEFT JOIN productdetails pd ON pd.productId = p.id
         WHERE p.statusId = 'S1'
         GROUP BY p.id, p.categoryId, p.brandId, p.view`,
        { type: QueryTypes.SELECT }
      ),
      db.Comment.findAll({
        attributes: ['productId', 'userId', 'star'],
        where: {
          productId: { [Op.not]: null },
          star: { [Op.gt]: 0 },
        },
        raw: true,
      }),
      db.sequelize.query(
        `SELECT au.userId AS userId,
                pd.productId AS productId,
                od.quantity AS quantity,
                op.createdAt AS purchasedAt
         FROM orderdetails od
         INNER JOIN orderproducts op ON op.id = od.orderId
         INNER JOIN addressusers au ON au.id = op.addressUserId
         INNER JOIN productdetailsizes pds ON pds.id = od.productId
         INNER JOIN productdetails pd ON pd.id = pds.productdetailId
         WHERE op.statusId <> 'S7'`,
        { type: QueryTypes.SELECT }
      ),
    ]);

    cache.model = buildHybridModel({ products, ratings, purchases });
    cache.builtAt = Date.now();
  } finally {
    cache.isBuilding = false;
  }
}

async function ensureFreshModel() {
  const isExpired = Date.now() - cache.builtAt > CACHE_TTL_MS;
  if (cache.builtAt === 0 || !cache.model) {
    await rebuildModel();
  } else if (isExpired && !cache.isBuilding) {
    rebuildModel().catch((err) => {
      console.error('[Recommender] Background refresh failed:', err.message);
    });
  }
}

/**
 * Returns recommended product IDs for a given userId (and optional contextProductId)
 * using the hybrid recommendation model.
 */
async function getRecommendedProductIds(userId, limit = 8, options = {}) {
  await ensureFreshModel();
  if (!cache.model) return [];
  return recommendHybrid(cache.model, userId, limit, options);
}

function invalidateCache() {
  cache.builtAt = 0;
  cache.model = null;
}

module.exports = {
  getRecommendedProductIds,
  rebuildModel,
  invalidateCache,
  buildHybridModel,
  recommendHybrid,
  recommendBaseline,
  evaluateModels,
};
