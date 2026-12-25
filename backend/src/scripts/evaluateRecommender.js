'use strict';

require('dotenv').config();
const { QueryTypes, Op } = require('sequelize');
const db = require('../models');
const { evaluateModels } = require('../services/recommenderService');

async function loadDatasetFromDb() {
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
      attributes: ['productId', 'userId', 'star', 'createdAt'],
      where: { productId: { [Op.not]: null }, star: { [Op.gt]: 0 } },
      order: [['createdAt', 'ASC'], ['id', 'ASC']],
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
       WHERE op.statusId <> 'S7'
       ORDER BY op.createdAt ASC, od.id ASC`,
      { type: QueryTypes.SELECT }
    ),
  ]);

  // Build per-user chronological holdout (hold out the last ~25% distinct products per user with >= 3 items)
  const userTimeline = new Map();
  const pushInteraction = (uid, pid, ts) => {
    const u = Number(uid);
    const p = Number(pid);
    if (!u || !p) return;
    if (!userTimeline.has(u)) userTimeline.set(u, []);
    userTimeline.get(u).push({ productId: p, ts: new Date(ts || 0).getTime() });
  };

  for (const r of ratings) pushInteraction(r.userId, r.productId, r.createdAt);
  for (const p of purchases) pushInteraction(p.userId, p.productId, p.purchasedAt);

  const holdout = new Map();
  for (const [uid, events] of userTimeline.entries()) {
    events.sort((a, b) => a.ts - b.ts);
    const distinct = [];
    const seen = new Set();
    for (const ev of events) {
      if (!seen.has(ev.productId)) {
        seen.add(ev.productId);
        distinct.push(ev.productId);
      }
    }
    if (distinct.length < 3) continue;
    const holdCount = Math.max(1, Math.floor(distinct.length * 0.25));
    holdout.set(uid, new Set(distinct.slice(distinct.length - holdCount)));
  }

  const isHeldOut = (uid, pid) => Boolean(holdout.get(Number(uid))?.has(Number(pid)));
  const trainRatings = ratings.filter((r) => !isHeldOut(r.userId, r.productId));
  const trainPurchases = purchases.filter((p) => !isHeldOut(p.userId, p.productId));

  return { products, ratings: trainRatings, purchases: trainPurchases, holdout };
}

async function runEvaluation() {
  const dataset = await loadDatasetFromDb();
  const report5 = evaluateModels({ ...dataset, k: 5 });
  const report10 = evaluateModels({ ...dataset, k: 10 });
  return {
    catalogSize: dataset.products.length,
    trainRatings: dataset.ratings.length,
    trainPurchases: dataset.purchases.length,
    evaluatedUsers: report5.evaluatedUsers,
    top5: report5,
    top10: report10,
  };
}

if (require.main === module) {
  runEvaluation()
    .then((result) => {
      console.log(JSON.stringify(result, null, 2));
      return db.sequelize.close();
    })
    .catch(async (err) => {
      console.error('[eval:recommender] Failed:', err);
      await db.sequelize.close().catch(() => {});
      process.exit(1);
    });
}

module.exports = { runEvaluation, loadDatasetFromDb };
