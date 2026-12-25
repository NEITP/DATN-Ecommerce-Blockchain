'use strict';

require('dotenv').config();
const { randomUUID } = require('node:crypto');
const db = require('../models');
const orderService = require('../services/orderService');
const blockchainLogService = require('../services/blockchainLogService');
const { syncPendingLogs } = require('../workers/blockchainSyncWorker');
const { getBlockchainContext } = require('../config/blockchain');

/**
 * Repeatable Tamper-Detection Demonstration Script for Thesis Defense:
 * 1. Creates a temporary synthetic order (leaves existing business data untouched).
 * 2. Anchors its hash-chained audit log onto Ethereum/Ganache.
 * 3. Runs 3-layer verification -> confirms VERIFIED (3/3 layers match).
 * 4. Deliberately alters totalPrice inside blockchainlogs.dataSnapshot in MySQL
 *    (simulating an unauthorized DBA/SQL injection edit bypassing the application).
 * 5. Runs 3-layer verification -> proves MISMATCH detected (dbHashMatch=false, onChainVerified=false).
 * 6. Restores the original snapshot and verifies recovery -> VERIFIED again.
 */
async function runTamperDemo() {
  const ctx = getBlockchainContext();
  if (!ctx.enabled) {
    throw new Error('BLOCKCHAIN_ENABLED must be true to run the on-chain tamper detection demo.');
  }

  const key = randomUUID().slice(0, 8);
  const customer = await db.User.create({
    email: `tamper-demo-${key}@eiser.local`,
    password: 'demo-unused-password-hash',
    firstName: 'Demo',
    lastName: 'TamperCheck',
    roleId: 'R2',
    statusId: 'S1',
  });
  const address = await db.AddressUser.create({
    userId: customer.id,
    shipName: 'Khách Demo Toàn Vẹn',
    shipAdress: 'Số 1 Đại Cồ Việt, Hà Nội',
  });
  const ship = await db.TypeShip.findOne({ order: [['id', 'ASC']] });
  const product = await db.Product.create({
    name: `Sản phẩm Kiểm chứng #${key}`,
    categoryId: 'AO',
    brandId: 'NIKE',
    statusId: 'S1',
  });
  const detail = await db.ProductDetail.create({
    productId: product.id,
    nameDetail: 'Đen',
    originalPrice: 500000,
    discountPrice: 450000,
  });
  const size = await db.ProductDetailSize.create({
    productdetailId: detail.id,
    sizeId: 'SIZE_L',
    stock: 10,
  });
  await db.ShopCart.create({
    userId: customer.id,
    productdetailsizeId: size.id,
    quantity: 2,
  });

  // 1. Create order (triggers Sequelize audit hook -> PENDING log)
  const created = await orderService.createNewOrder(
    { addressUserId: address.id, typeShipId: ship.id, note: `Tamper demo ${key}` },
    customer
  );
  if (created.errCode !== 0) {
    throw new Error(`Order creation failed: ${created.errMessage}`);
  }
  const orderId = created.data.id;

  // 2. Sync pending logs onto Ganache
  const syncResult = await syncPendingLogs({ maxBatches: 10 });
  const logRow = await db.BlockchainLog.findOne({
    where: { tableName: 'orderproducts', recordId: orderId, action: 'create' },
    order: [['id', 'ASC']],
  });
  if (!logRow) {
    throw new Error(`Audit log not found for order #${orderId}`);
  }

  // 3. Verify BEFORE tampering
  const beforeVerify = await blockchainLogService.verifyBlockchainLogById(logRow.id);
  const originalSnapshot = logRow.dataSnapshot;
  const tamperedObj = JSON.parse(originalSnapshot);
  const originalTotal = tamperedObj.totalPrice;
  tamperedObj.totalPrice = 0;

  let afterTamperVerify;
  let afterRestoreVerify;
  try {
    // 4. Direct raw SQL modification bypassing Sequelize hooks (simulating insider DB tamper)
    await db.sequelize.query('UPDATE blockchainlogs SET dataSnapshot = ? WHERE id = ?', {
      replacements: [JSON.stringify(tamperedObj), logRow.id],
    });

    // 5. Verify AFTER tampering
    afterTamperVerify = await blockchainLogService.verifyBlockchainLogById(logRow.id);
  } finally {
    // 6. Always restore original snapshot so DB hash chain stays clean
    await db.sequelize.query('UPDATE blockchainlogs SET dataSnapshot = ? WHERE id = ?', {
      replacements: [originalSnapshot, logRow.id],
    });
    afterRestoreVerify = await blockchainLogService.verifyBlockchainLogById(logRow.id);
  }

  return {
    orderId,
    logId: logRow.id,
    txHash: logRow.txHash,
    blockNumber: logRow.blockNumber,
    syncResult: {
      synced: syncResult.synced,
      failed: syncResult.failed,
      txCount: syncResult.txHashes?.length || 0,
    },
    tamperedField: { field: 'totalPrice', before: originalTotal, after: 0 },
    beforeTamper: {
      verdict: beforeVerify.data.verdict,
      dbHashMatch: beforeVerify.data.dbHashMatch,
      chainLinkValid: beforeVerify.data.chainLinkValid,
      onChainVerified: beforeVerify.data.onChainVerified,
    },
    afterTamper: {
      verdict: afterTamperVerify.data.verdict,
      dbHashMatch: afterTamperVerify.data.dbHashMatch,
      chainLinkValid: afterTamperVerify.data.chainLinkValid,
      onChainVerified: afterTamperVerify.data.onChainVerified,
      storedHash: afterTamperVerify.data.storedHash,
      recomputedHash: afterTamperVerify.data.recomputedHash,
    },
    afterRestore: {
      verdict: afterRestoreVerify.data.verdict,
      dbHashMatch: afterRestoreVerify.data.dbHashMatch,
      chainLinkValid: afterRestoreVerify.data.chainLinkValid,
      onChainVerified: afterRestoreVerify.data.onChainVerified,
    },
  };
}

if (require.main === module) {
  runTamperDemo()
    .then((report) => {
      console.log(JSON.stringify(report, null, 2));
      const ok =
        report.beforeTamper.verdict === 'VERIFIED' &&
        report.afterTamper.verdict === 'MISMATCH' &&
        report.afterTamper.dbHashMatch === false &&
        report.afterTamper.onChainVerified === false &&
        report.afterRestore.verdict === 'VERIFIED';
      if (!ok) process.exitCode = 1;
      getBlockchainContext().provider?.destroy();
      return db.sequelize.close();
    })
    .catch(async (err) => {
      console.error('[demo:tamper] Failed:', err);
      getBlockchainContext().provider?.destroy();
      await db.sequelize.close().catch(() => {});
      process.exit(1);
    });
}

module.exports = { runTamperDemo };
