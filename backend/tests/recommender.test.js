'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const recommender = require('../src/services/recommenderService');

function buildClusterDataset() {
  const categories = ['AO', 'QUAN', 'GIAY', 'PHUKIEN'];
  const brands = ['NIKE', 'ADIDAS', 'UNIQLO', 'ZARA'];
  const products = [];
  for (let i = 1; i <= 40; i += 1) {
    const cluster = (i - 1) % 4;
    products.push({
      id: i,
      categoryId: categories[cluster],
      brandId: brands[cluster],
      view: 50 + (i % 7) * 20,
      price: 250000 + cluster * 150000 + (i % 3) * 30000,
    });
  }

  const ratings = [];
  const purchases = [];
  const holdout = new Map();

  // 20 users divided into 4 taste clusters.
  // Half have only purchases (no reviews), half have purchases + reviews.
  for (let u = 1; u <= 20; u += 1) {
    const cluster = (u - 1) % 4;
    const clusterItems = products.filter((p) => (p.id - 1) % 4 === cluster).map((p) => p.id);
    const trainItems = clusterItems.slice(0, 5);
    const testItems = clusterItems.slice(5, 8);
    holdout.set(u, new Set(testItems));

    for (const pid of trainItems) {
      purchases.push({ userId: u, productId: pid, quantity: 1, purchasedAt: Date.now() - 86400000 });
      if (u <= 10) {
        ratings.push({ userId: u, productId: pid, star: 5 });
      }
    }
    // Give ratings-only users some ratings on held-out items from peers in the same cluster
    if (u <= 6) {
      ratings.push({ userId: u, productId: clusterItems[5], star: 5 });
      purchases.push({ userId: u, productId: clusterItems[5], quantity: 1, purchasedAt: Date.now() - 43200000 });
      holdout.set(u, new Set(clusterItems.slice(6, 9)));
    }
  }

  return { products, ratings, purchases, holdout };
}

test('hybrid recommender personalizes purchase-only users using purchases and content affinity', () => {
  const { products, ratings, purchases } = buildClusterDataset();
  const model = recommender.buildHybridModel({ products, ratings, purchases });

  // User 13 is in cluster 0 (AO / NIKE) with purchases only and 0 reviews
  const recIds = recommender.recommendHybrid(model, 13, 5);
  assert.equal(recIds.length, 5);

  const byId = new Map(products.map((p) => [p.id, p]));
  const userPurchased = new Set(purchases.filter((p) => p.userId === 13).map((p) => p.productId));
  for (const pid of recIds) {
    assert.ok(!userPurchased.has(pid), 'should not recommend already purchased item');
  }
  const matchingClusterCount = recIds.filter((pid) => byId.get(pid).categoryId === 'AO').length;
  assert.ok(matchingClusterCount >= 4, `expected >= 4 AO items for cluster-0 buyer, got ${matchingClusterCount}`);
});

test('shrinkage prevents a single noisy co-rating from dominating strong multi-user co-interactions', () => {
  const products = [
    { id: 1, categoryId: 'GIAY', brandId: 'NIKE', view: 100, price: 600000 },
    { id: 2, categoryId: 'AO', brandId: 'ZARA', view: 100, price: 300000 },
    { id: 3, categoryId: 'AO', brandId: 'ZARA', view: 100, price: 300000 },
  ];
  const ratings = [
    // Target user 100 liked item 1
    { userId: 100, productId: 1, star: 5 },
    // Item 2 shares ONLY 1 user with item 1 (perfect 1.0 raw cosine)
    { userId: 1, productId: 1, star: 5 },
    { userId: 1, productId: 2, star: 5 },
    // Item 3 shares 6 users with item 1 (slightly varied stars, much stronger evidence)
    { userId: 2, productId: 1, star: 5 }, { userId: 2, productId: 3, star: 5 },
    { userId: 3, productId: 1, star: 5 }, { userId: 3, productId: 3, star: 4 },
    { userId: 4, productId: 1, star: 4 }, { userId: 4, productId: 3, star: 5 },
    { userId: 5, productId: 1, star: 5 }, { userId: 5, productId: 3, star: 5 },
    { userId: 6, productId: 1, star: 5 }, { userId: 6, productId: 3, star: 4 },
    { userId: 7, productId: 1, star: 4 }, { userId: 7, productId: 3, star: 5 },
  ];
  const model = recommender.buildHybridModel({ products, ratings, purchases: [] });
  const recIds = recommender.recommendHybrid(model, 100, 2);
  assert.equal(recIds[0], 3, 'item backed by 6 co-users must outrank 1-user coincidence');
});

test('context productId excludes itself and boosts same-category/brand items for cold-start visitors', () => {
  const { products, ratings, purchases } = buildClusterDataset();
  const model = recommender.buildHybridModel({ products, ratings, purchases });

  const recIds = recommender.recommendHybrid(model, null, 6, { contextProductId: 3 }); // cluster 2: GIAY/UNIQLO
  assert.equal(recIds.length, 6);
  assert.ok(!recIds.includes(3), 'must not recommend the context product itself');
  const byId = new Map(products.map((p) => [p.id, p]));
  const sameCategory = recIds.filter((pid) => byId.get(pid).categoryId === 'GIAY').length;
  assert.ok(sameCategory >= 4, `expected >= 4 GIAY items around context product 3, got ${sameCategory}`);
});

test('offline ranking evaluation proves hybrid model outperforms legacy ratings-only baseline', () => {
  const { products, ratings, purchases, holdout } = buildClusterDataset();
  const report = recommender.evaluateModels({ products, ratings, purchases, holdout, k: 5 });

  assert.equal(report.k, 5);
  assert.equal(report.evaluatedUsers, 20);
  for (const variant of [report.baseline, report.hybrid]) {
    assert.ok(variant.precisionAtK >= 0 && variant.precisionAtK <= 1);
    assert.ok(variant.recallAtK >= 0 && variant.recallAtK <= 1);
    assert.ok(variant.ndcgAtK >= 0 && variant.ndcgAtK <= 1);
    assert.ok(variant.hitRateAtK >= 0 && variant.hitRateAtK <= 1);
    assert.ok(variant.mrrAtK >= 0 && variant.mrrAtK <= 1);
    assert.ok(variant.coverage >= 0 && variant.coverage <= 1);
  }
  assert.ok(
    report.hybrid.ndcgAtK > report.baseline.ndcgAtK,
    `expected hybrid NDCG (${report.hybrid.ndcgAtK}) > baseline (${report.baseline.ndcgAtK})`
  );
  assert.ok(
    report.hybrid.recallAtK > report.baseline.recallAtK,
    `expected hybrid Recall (${report.hybrid.recallAtK}) > baseline (${report.baseline.recallAtK})`
  );
});
