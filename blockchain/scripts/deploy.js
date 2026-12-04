'use strict';

const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');
require('dotenv').config({ path: path.resolve(__dirname, '..', '..', '.env') });

const artifactPath = path.join(__dirname, '..', 'artifacts', 'BlockchainLog.json');
const deploymentPath = path.join(__dirname, '..', 'artifacts', 'deployment.json');

async function deploy() {
  if (!fs.existsSync(artifactPath)) {
    throw new Error('Artifact not found. Run `npm run compile` first.');
  }

  const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
  const rpcUrl = process.env.BLOCKCHAIN_RPC_URL || 'http://127.0.0.1:7545';
  const privateKey = process.env.BLOCKCHAIN_PRIVATE_KEY;

  const provider = new ethers.JsonRpcProvider(rpcUrl);
  let signer;

  if (privateKey) {
    signer = new ethers.Wallet(privateKey, provider);
  } else {
    // Local Ganache convenience fallback (only for dev networks with unlocked accounts)
    signer = await provider.getSigner(0);
  }

  const network = await provider.getNetwork();
  const deployerAddress = await signer.getAddress();
  console.log(`Deploying BlockchainLog from ${deployerAddress} on chainId=${network.chainId} (${rpcUrl})...`);

  const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, signer);
  const contract = await factory.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  const txHash = contract.deploymentTransaction().hash;

  const deployment = {
    contractName: 'BlockchainLog',
    address,
    txHash,
    chainId: network.chainId.toString(),
    deployer: deployerAddress,
    deployedAt: new Date().toISOString(),
  };

  fs.writeFileSync(deploymentPath, JSON.stringify(deployment, null, 2), 'utf8');
  console.log(`Deployed BlockchainLog at ${address} (tx: ${txHash})`);
  return deployment;
}

if (require.main === module) {
  deploy().catch((err) => {
    console.error('Deployment failed:', err);
    process.exit(1);
  });
}

module.exports = { deploy };
