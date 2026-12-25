'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { deploy } = require('../scripts/deploy');
test('running the deployer twice preserves the same contract and transaction', {
  skip: !process.env.TEST_RPC_URL,
}, async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'eiser-deploy-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const opts = { rpcUrl: process.env.TEST_RPC_URL, deploymentPath: path.join(dir, 'deployment.json'), privateKey: '', address: '' };
  const first = await deploy(opts);
  const next = await deploy(opts);
  assert.equal(first.txHash, next.txHash);
  assert.equal(next.address, first.address);
  assert.deepEqual(JSON.parse(fs.readFileSync(opts.deploymentPath, 'utf8')), first);
  fs.writeFileSync(opts.deploymentPath, JSON.stringify({ ...first, chainId: '99' }));
  await assert.rejects(deploy(opts), /chainId/);
});
