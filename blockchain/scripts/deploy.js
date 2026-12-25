'use strict';

const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');
require('dotenv').config({ path: path.resolve(__dirname, '..', '..', '.env') });

const artifactPath = path.join(__dirname, '..', 'artifacts', 'BlockchainLog.json');

async function deploy({
  rpcUrl = process.env.BLOCKCHAIN_RPC_URL || 'http://127.0.0.1:8545',
  privateKey = process.env.BLOCKCHAIN_PRIVATE_KEY,
  deploymentPath = process.env.BLOCKCHAIN_DEPLOYMENT_PATH || path.join(__dirname, '..', 'artifacts', 'deployment.json'),
  address = process.env.BLOCKCHAIN_CONTRACT_ADDRESS,
} = {}) {
  const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  try {
    const chainId = (await provider.getNetwork()).chainId.toString();
    const signer = privateKey ? new ethers.Wallet(privateKey, provider) : await provider.getSigner(0);
    const deployer = await signer.getAddress();
    const saved = fs.existsSync(deploymentPath) && JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
    if (saved && saved.chainId !== chainId) throw new Error('Saved chainId differs from RPC. Check deployment.json.');
    if (saved && address && ethers.getAddress(address) !== ethers.getAddress(saved.address)) {
      throw new Error('Configured contract differs from deployment.json');
    }
    if (saved || address) {
      const target = ethers.getAddress(address || saved.address);
      const contract = new ethers.Contract(target, artifact.abi, provider);
      if (await provider.getCode(target) === '0x') throw new Error('Contract missing. Check Ganache volume and address.');
      await contract.getLogCount();
      if (!await contract.authorizedWriters(deployer)) throw new Error('Signer is not an authorized writer.');
      console.log('Reusing BlockchainLog at', target);
      return saved || { address: target, chainId };
    }

    const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, signer);
    const contract = await factory.deploy();
    await contract.waitForDeployment();
    const deployment = {
      contractName: 'BlockchainLog',
      address: await contract.getAddress(),
      txHash: contract.deploymentTransaction().hash,
      chainId, deployer, deployedAt: new Date().toISOString(),
    };
    const tmp = deploymentPath + '.' + process.pid + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(deployment, null, 2), 'utf8');
    fs.renameSync(tmp, deploymentPath);
    console.log('Deployed BlockchainLog at', deployment.address);
    return deployment;
  } finally {
    provider.destroy();
  }
}

if (require.main === module) {
  deploy().catch(err => {
    console.error('Deployment failed:', err.message);
    process.exitCode = 1;
  });
}

module.exports = { deploy };
