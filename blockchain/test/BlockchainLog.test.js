'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');
const { compile } = require('../scripts/compile');

test('BlockchainLog Solidity contract compiles with optimizer and produces valid ABI + bytecode', () => {
  const artifact = compile();
  assert.equal(artifact.contractName, 'BlockchainLog');
  assert.ok(Array.isArray(artifact.abi) && artifact.abi.length > 0, 'ABI should not be empty');
  assert.ok(artifact.bytecode.startsWith('0x') && artifact.bytecode.length > 200, 'Bytecode should be valid hex');

  const iface = new ethers.Interface(artifact.abi);

  // Verify access-control & security methods exist
  assert.ok(iface.getFunction('owner'), 'Should expose owner()');
  assert.ok(iface.getFunction('transferOwnership'), 'Should expose transferOwnership()');
  assert.ok(iface.getFunction('setWriter'), 'Should expose setWriter()');
  assert.ok(iface.getFunction('authorizedWriters'), 'Should expose authorizedWriters()');

  // Verify gas-optimized bytes32 / batch / paginated APIs exist
  const addLogFn = iface.getFunction('addLog');
  assert.equal(addLogFn.inputs.length, 5);
  assert.equal(addLogFn.inputs[2].type, 'uint8', 'Action should be enum/uint8');
  assert.equal(addLogFn.inputs[3].type, 'bytes32', 'dataHash should be bytes32');
  assert.equal(addLogFn.inputs[4].type, 'bytes32', 'previousHash should be bytes32');

  assert.ok(iface.getFunction('addLogBatch'), 'Should expose addLogBatch()');
  assert.ok(iface.getFunction('getLogs'), 'Should expose paginated getLogs()');
  assert.ok(iface.getFunction('hashExists'), 'Should expose O(1) hashExists()');
  assert.ok(iface.getFunction('verifyHash'), 'Should expose verifyHash()');

  // Verify indexed event parameters
  const logAddedEvent = iface.getEvent('LogAdded');
  const indexedInputs = logAddedEvent.inputs.filter((i) => i.indexed);
  assert.equal(indexedInputs.length, 3, 'LogAdded should have 3 indexed parameters');

  // Verify encoding roundtrip for addLog
  const sampleHash = ethers.sha256(ethers.toUtf8Bytes('order:1:create'));
  const zeroHash = ethers.ZeroHash;
  const encoded = iface.encodeFunctionData('addLog', ['orderproducts', 1, 0, sampleHash, zeroHash]);
  const decoded = iface.decodeFunctionData('addLog', encoded);
  assert.equal(decoded[0], 'orderproducts');
  assert.equal(decoded[1], 1n);
  assert.equal(decoded[2], 0n);
  assert.equal(decoded[3], sampleHash);
  assert.equal(decoded[4], zeroHash);

  // Verify artifact file persisted on disk
  const artifactPath = path.join(__dirname, '..', 'artifacts', 'BlockchainLog.json');
  assert.ok(fs.existsSync(artifactPath), 'Compiled artifact JSON must exist');
});


// Requires a disposable JSON-RPC chain (for example Ganache).
test('deployed contract enforces writer access and records hashes', { skip: !process.env.TEST_RPC_URL }, async () => {
  const provider = new ethers.JsonRpcProvider(process.env.TEST_RPC_URL);
  try {
    const owner = await provider.getSigner(0);
    const stranger = await provider.getSigner(1);
    const artifact = compile();
    const contract = await new ethers.ContractFactory(artifact.abi, artifact.bytecode, owner).deploy();
    await contract.waitForDeployment();
    const hash = ethers.id('order:42:create');
    const args = ['orders', 42, 0, hash, ethers.ZeroHash];
    assert.equal(await contract.owner(), await owner.getAddress());
    await assert.rejects(contract.connect(stranger).addLog.staticCall(...args));
    await assert.rejects(contract.connect(stranger).setWriter.staticCall(await stranger.getAddress(), true));
    const receipt = await (await contract.addLog(...args)).wait();
    assert.ok(receipt.logs.some((log) => contract.interface.parseLog(log)?.name === 'LogAdded'));
    assert.equal(await contract.logCounter(), 1n);
    assert.equal(await contract.latestHash(), hash);
    assert.equal(await contract.hashExists(hash), true);
    await assert.rejects(contract.addLog.staticCall(...args));
    await (await contract.setWriter(await stranger.getAddress(), true)).wait();
    const nextHash = ethers.id('order:42:update');
    await (await contract.connect(stranger).addLog('orders', 42, 1, nextHash, hash)).wait();
    assert.equal(await contract.logCounter(), 2n);
    assert.equal(await contract.latestHash(), nextHash);
    await (await contract.setWriter(await stranger.getAddress(), false)).wait();
    await assert.rejects(contract.connect(stranger).addLog.staticCall('orders', 42, 2, ethers.id('order:42:delete'), nextHash));
  } finally {
    provider.destroy();
  }
});
