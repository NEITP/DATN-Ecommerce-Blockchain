'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'unit-test-jwt-secret-key-at-least-32-characters-long';

const { signAccessToken, verifyAccessToken } = require('../src/utils/jwt');
const { serializeUser, formatOrderCompat } = require('../src/utils/serializer');
const {
  GENESIS_HASH,
  stableStringify,
  computeAuditHash,
  actionToEnum,
  enumToAction,
} = require('../src/utils/hash');
const {
  buildVnpayPaymentUrl,
  sortVnpayParams,
  signVnpayParams,
  verifyVnpaySignature,
  validateVnpayCallback,
} = require('../src/utils/vnpay');
const {
  validateVoucherWindow,
  calculateVoucherDiscount,
  computeOrderTotals,
} = require('../src/utils/pricing');
const { resolveContractAddress, loadArtifact } = require('../src/config/blockchain');

// ==================== JWT TESTS ====================
test('JWT signs access token with Unix-second expiry (~3 days, NOT milliseconds)', () => {
  const beforeSec = Math.floor(Date.now() / 1000);
  const token = signAccessToken({ id: 42, roleId: 'R2' });
  const decoded = verifyAccessToken(token);
  const afterSec = Math.floor(Date.now() / 1000);

  assert.equal(decoded.sub, '42');
  assert.equal(decoded.id, 42);
  assert.equal(decoded.roleId, 'R2');

  // iat and exp must be Unix seconds (~1.7e9), NEVER milliseconds (~1.7e12)
  assert.ok(decoded.iat >= beforeSec - 1 && decoded.iat <= afterSec + 1);
  assert.ok(decoded.exp < 10_000_000_000, 'exp must be Unix seconds, not milliseconds');

  const expectedTtlSeconds = 3 * 24 * 60 * 60; // 259200s
  assert.equal(decoded.exp - decoded.iat, expectedTtlSeconds);
});

test('JWT verification rejects wrong secret or tampered payload', () => {
  const token = signAccessToken({ id: 7, roleId: 'R1' });
  assert.throws(() => verifyAccessToken(token, { secret: 'wrong-secret-key-value-32-chars!!' }));

  const parts = token.split('.');
  const tamperedPayload = Buffer.from(
    JSON.stringify({ sub: '1', id: 1, roleId: 'R1', iss: 'DATN-Ecommerce', exp: Math.floor(Date.now() / 1000) + 3600 })
  ).toString('base64url');
  const tamperedToken = `${parts[0]}.${tamperedPayload}.${parts[2]}`;
  assert.throws(() => verifyAccessToken(tamperedToken));
});

// ==================== SERIALIZER TESTS ====================
test('serializeUser strips all sensitive credentials and token fields', () => {
  const rawUser = {
    id: 10,
    email: 'alice@example.com',
    firstName: 'Alice',
    lastName: 'Nguyen',
    roleId: 'R2',
    statusId: 'S1',
    image: Buffer.from('/uploads/avatar.png', 'utf8'),
    password: '$2a$10$hashedpassword',
    usertoken: 'legacy-token-123',
    verifyEmailToken: 'verify-abc',
    verifyEmailExpiresAt: new Date(),
    resetPasswordToken: 'reset-xyz',
    resetPasswordExpiresAt: new Date(),
  };

  const safe = serializeUser(rawUser);
  assert.equal(safe.id, 10);
  assert.equal(safe.email, 'alice@example.com');
  assert.equal(safe.image, '/uploads/avatar.png');
  assert.equal('password' in safe, false);
  assert.equal('usertoken' in safe, false);
  assert.equal('verifyEmailToken' in safe, false);
  assert.equal('verifyEmailExpiresAt' in safe, false);
  assert.equal('resetPasswordToken' in safe, false);
  assert.equal('resetPasswordExpiresAt' in safe, false);

  // Also test Sequelize-like model instance with .get({ plain: true })
  const fakeInstance = { get: () => ({ ...rawUser }) };
  const safeFromModel = serializeUser(fakeInstance);
  assert.equal('password' in safeFromModel, false);
  assert.equal('resetPasswordToken' in safeFromModel, false);

  // formatOrderCompat preserves both modern and legacy online payment fields and scrubs nested users
  const order = formatOrderCompat({
    id: 99,
    isPaymentOnline: true,
    userData: rawUser,
    shipperData: rawUser,
  });
  assert.equal(order.isPaymentOnline, true);
  assert.equal(order.isPaymentOnlien, 1);
  assert.equal('password' in order.userData, false);
  assert.equal('password' in order.shipperData, false);
});

// ==================== AUDIT HASH CHAIN TESTS ====================
test('Canonical audit hash is deterministic across key ordering and detects tampering', () => {
  const snapA = { totalPrice: 500000, statusId: 'S3', meta: { z: 1, a: 2 } };
  const snapB = { meta: { a: 2, z: 1 }, statusId: 'S3', totalPrice: 500000 };

  assert.equal(stableStringify(snapA), stableStringify(snapB));

  const hash1 = computeAuditHash({
    tableName: 'OrderProducts',
    recordId: 101,
    action: 'create',
    dataSnapshot: snapA,
    previousHash: GENESIS_HASH,
  });

  const hash1Reordered = computeAuditHash({
    tableName: 'OrderProducts',
    recordId: 101,
    action: 'create',
    dataSnapshot: snapB,
    previousHash: GENESIS_HASH,
  });

  assert.match(hash1, /^0x[0-9a-f]{64}$/);
  assert.equal(hash1, hash1Reordered);

  // Chain link #2 referencing hash1
  const hash2 = computeAuditHash({
    tableName: 'OrderProducts',
    recordId: 101,
    action: 'update',
    dataSnapshot: { ...snapA, statusId: 'S6' },
    previousHash: hash1,
  });

  // Tampering with snapshot price changes hash
  const tamperedSnapshotHash = computeAuditHash({
    tableName: 'OrderProducts',
    recordId: 101,
    action: 'create',
    dataSnapshot: { ...snapA, totalPrice: 1 },
    previousHash: GENESIS_HASH,
  });
  assert.notEqual(tamperedSnapshotHash, hash1);

  // Tampering with previousHash breaks the chain link
  const tamperedChainHash = computeAuditHash({
    tableName: 'OrderProducts',
    recordId: 101,
    action: 'update',
    dataSnapshot: { ...snapA, statusId: 'S6' },
    previousHash: tamperedSnapshotHash,
  });
  assert.notEqual(tamperedChainHash, hash2);

  assert.equal(actionToEnum('create'), 0);
  assert.equal(actionToEnum('update'), 1);
  assert.equal(actionToEnum('delete'), 2);
  assert.equal(enumToAction(0), 'create');
  assert.equal(enumToAction(1), 'update');
  assert.equal(enumToAction(2), 'delete');
});

// ==================== VNPAY HMAC-SHA512 TESTS ====================
test('VNPay builds signed URL and validates valid/tampered/failed/amount-mismatched callbacks', () => {
  const secretKey = 'VNPAY_TEST_SECRET_KEY_HMAC_SHA512';
  const built = buildVnpayPaymentUrl({
    amountVnd: 250000,
    txnRef: 'ORDER-2026-0001',
    orderInfo: 'Thanh toan don hang #1',
    ipAddr: '::ffff:127.0.0.1',
    tmnCode: 'TESTTMN1',
    secretKey,
    returnUrl: 'http://localhost:5000/payment/vnpay_return',
  });

  assert.ok(built.url.startsWith('https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?'));
  assert.match(built.createDate, /^\d{14}$/);
  assert.equal(built.params.vnp_Amount, '25000000');
  assert.match(built.params.vnp_SecureHash, /^[0-9a-f]{128}$/);

  // Construct valid callback payload
  const callbackBase = {
    vnp_TmnCode: 'TESTTMN1',
    vnp_Amount: '25000000',
    vnp_BankCode: 'NCB',
    vnp_OrderInfo: 'Thanh toan don hang #1',
    vnp_ResponseCode: '00',
    vnp_TransactionStatus: '00',
    vnp_TxnRef: 'ORDER-2026-0001',
    vnp_PayDate: built.createDate,
  };
  const validSig = signVnpayParams(sortVnpayParams(callbackBase), secretKey);
  const validCallback = { ...callbackBase, vnp_SecureHash: validSig };

  assert.equal(verifyVnpaySignature(validCallback, secretKey), true);
  assert.deepEqual(
    validateVnpayCallback(validCallback, { expectedAmountVnd: 250000, secretKey }),
    { valid: true, code: '00' }
  );

  // Bad signature rejected
  const badHashCallback = {
    ...validCallback,
    vnp_SecureHash: 'a'.repeat(128),
  };
  assert.equal(verifyVnpaySignature(badHashCallback, secretKey), false);
  const badSigResult = validateVnpayCallback(badHashCallback, { expectedAmountVnd: 250000, secretKey });
  assert.equal(badSigResult.valid, false);
  assert.equal(badSigResult.code, '97');

  // Amount mismatch rejected (even with valid signature for tampered amount)
  const wrongAmountBase = { ...callbackBase, vnp_Amount: '100000' };
  const wrongAmountCallback = {
    ...wrongAmountBase,
    vnp_SecureHash: signVnpayParams(sortVnpayParams(wrongAmountBase), secretKey),
  };
  const amountResult = validateVnpayCallback(wrongAmountCallback, { expectedAmountVnd: 250000, secretKey });
  assert.equal(amountResult.valid, false);
  assert.equal(amountResult.code, '04');

  // Non-'00' response code rejected
  const failedBase = { ...callbackBase, vnp_ResponseCode: '24', vnp_TransactionStatus: '02' };
  const failedCallback = {
    ...failedBase,
    vnp_SecureHash: signVnpayParams(sortVnpayParams(failedBase), secretKey),
  };
  const failedResult = validateVnpayCallback(failedCallback, { expectedAmountVnd: 250000, secretKey });
  assert.equal(failedResult.valid, false);
  assert.equal(failedResult.paymentFailed, true);
  assert.equal(failedResult.code, '24');
});

// ==================== PRICING & VOUCHER TESTS ====================
test('Server-side pricing & voucher calculation handles percent cap, fixed cash, minValue, and clamping', () => {
  // Percent voucher capped by maxValue
  const pctTotals = computeOrderTotals({
    items: [
      { quantity: 2, unitPrice: 300000 },
      { quantity: 1, unitPrice: 400000 },
    ],
    shippingFee: 30000,
    typeVoucher: { typeVoucher: 'percent', value: 20, maxValue: 150000, minValue: 500000 },
  });
  assert.equal(pctTotals.valid, true);
  assert.equal(pctTotals.subtotal, 1000000);
  assert.equal(pctTotals.discountAmount, 150000); // 20% of 1M = 200k, capped at 150k
  assert.equal(pctTotals.totalPrice, 880000); // 1M - 150k + 30k

  // Fixed cash voucher clamped to subtotal (never negative)
  const cashDiscount = calculateVoucherDiscount(50000, {
    typeVoucher: 'cash',
    value: 100000,
    maxValue: 100000,
    minValue: 0,
  });
  assert.equal(cashDiscount.valid, true);
  assert.equal(cashDiscount.discount, 50000);

  // Below minimum order value rejected
  const belowMin = computeOrderTotals({
    items: [{ quantity: 1, unitPrice: 100000 }],
    shippingFee: 20000,
    typeVoucher: { typeVoucher: 'percent', value: 10, maxValue: 50000, minValue: 500000 },
  });
  assert.equal(belowMin.valid, false);

  // Voucher date window validation (active, future, expired)
  const now = Date.now();
  assert.equal(
    validateVoucherWindow({ fromDate: String(now - 60_000), toDate: String(now + 60_000) }, now).valid,
    true
  );
  assert.equal(
    validateVoucherWindow({ fromDate: String(now + 60_000), toDate: String(now + 120_000) }, now).valid,
    false
  );
  assert.equal(
    validateVoucherWindow({ fromDate: String(now - 120_000), toDate: String(now - 60_000) }, now).valid,
    false
  );

  // Reject invalid quantity
  assert.throws(() =>
    computeOrderTotals({ items: [{ quantity: 0, unitPrice: 100000 }] })
  );
  assert.throws(() =>
    computeOrderTotals({ items: [{ quantity: -2, unitPrice: 100000 }] })
  );
});

// ==================== BLOCKCHAIN CONFIG FALLBACK TESTS ====================
test('Blockchain config loads compiled ABI artifact and falls back to deployment.json when env unset', () => {
  const artifact = loadArtifact();
  assert.ok(Array.isArray(artifact.abi) && artifact.abi.length > 0);

  const prevAddr = process.env.BLOCKCHAIN_CONTRACT_ADDRESS;
  const prevDeployPath = process.env.BLOCKCHAIN_DEPLOYMENT_PATH;
  const tmpFile = path.join(os.tmpdir(), `datn-deployment-${Date.now()}.json`);

  try {
    delete process.env.BLOCKCHAIN_CONTRACT_ADDRESS;
    fs.writeFileSync(
      tmpFile,
      JSON.stringify({ address: '0x1111111111111111111111111111111111111111' }),
      'utf8'
    );
    process.env.BLOCKCHAIN_DEPLOYMENT_PATH = tmpFile;

    assert.equal(resolveContractAddress(), '0x1111111111111111111111111111111111111111');

    // Env var takes precedence over deployment.json
    process.env.BLOCKCHAIN_CONTRACT_ADDRESS = '0x2222222222222222222222222222222222222222';
    assert.equal(resolveContractAddress(), '0x2222222222222222222222222222222222222222');
  } finally {
    if (prevAddr === undefined) delete process.env.BLOCKCHAIN_CONTRACT_ADDRESS;
    else process.env.BLOCKCHAIN_CONTRACT_ADDRESS = prevAddr;
    if (prevDeployPath === undefined) delete process.env.BLOCKCHAIN_DEPLOYMENT_PATH;
    else process.env.BLOCKCHAIN_DEPLOYMENT_PATH = prevDeployPath;
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
});


test('production JWT secret policy', (t) => {
  const previousEnv = process.env.NODE_ENV;
  const previousSecret = process.env.JWT_SECRET;
  t.after(() => { process.env.NODE_ENV = previousEnv; process.env.JWT_SECRET = previousSecret; });
  process.env.NODE_ENV = 'production';
  delete process.env.JWT_SECRET;
  assert.throws(() => signAccessToken(1), /JWT_SECRET/);
  for (const value of ['', 'short', 'datn-dev-only-jwt-secret-change-in-production-32chars', 'replace_with_at_least_64_random_hex_characters', 'changeme-super-secret-jwt-key-32chars']) { process.env.JWT_SECRET = value; assert.throws(() => signAccessToken(1), /JWT_SECRET/); }
  process.env.JWT_SECRET = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  assert.doesNotThrow(() => verifyAccessToken(signAccessToken(1)));
  process.env.NODE_ENV = 'test';
  delete process.env.JWT_SECRET;
  assert.doesNotThrow(() => verifyAccessToken(signAccessToken(1)));
  process.env.JWT_SECRET = 'short';
  assert.doesNotThrow(() => verifyAccessToken(signAccessToken(1)));
});


test('server rejects invalid production JWT secret before startup', () => {
  const { spawnSync } = require('node:child_process');
  const result = spawnSync(process.execPath, [path.join(__dirname, '../src/server.js')], {
    env: { ...process.env, NODE_ENV: 'production', JWT_SECRET: 'short' },
    encoding: 'utf8',
    timeout: 5000,
  });
  assert.ifError(result.error);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /JWT_SECRET/);
});
