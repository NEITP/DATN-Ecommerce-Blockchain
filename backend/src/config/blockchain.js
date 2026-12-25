'use strict';

const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');

const ARTIFACT_CANDIDATE_PATHS = [
  path.resolve(__dirname, '..', '..', '..', 'blockchain', 'artifacts', 'BlockchainLog.json'),
  path.resolve('/app', 'blockchain', 'artifacts', 'BlockchainLog.json'),
  path.resolve(__dirname, '..', '..', 'blockchain', 'artifacts', 'BlockchainLog.json'),
];

const DEPLOYMENT_CANDIDATE_PATHS = [
  path.resolve(__dirname, '..', '..', '..', 'blockchain', 'artifacts', 'deployment.json'),
  path.resolve('/app', 'blockchain', 'artifacts', 'deployment.json'),
  path.resolve(__dirname, '..', '..', 'blockchain', 'artifacts', 'deployment.json'),
];

const state = {
  initialized: false,
  connected: false,
  enabled: process.env.BLOCKCHAIN_ENABLED !== 'false',
  rpcUrl: process.env.BLOCKCHAIN_RPC_URL || 'http://127.0.0.1:8545',
  contractAddress: null,
  signerAddress: null,
  chainId: null,
  provider: null,
  signer: null,
  contract: null,
  abi: null,
  lastError: null,
};

function findExistingPath(configuredPath, candidates) {
  if (configuredPath && configuredPath.trim()) {
    return configuredPath.trim();
  }
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return candidates[0];
}

function loadArtifact() {
  const artifactPath = findExistingPath(process.env.BLOCKCHAIN_ARTIFACT_PATH, ARTIFACT_CANDIDATE_PATHS);
  if (!fs.existsSync(artifactPath)) {
    throw new Error(`Blockchain artifact not found at ${artifactPath}`);
  }
  const raw = fs.readFileSync(artifactPath, 'utf8');
  return JSON.parse(raw);
}

function resolveContractAddress() {
  if (process.env.BLOCKCHAIN_CONTRACT_ADDRESS && process.env.BLOCKCHAIN_CONTRACT_ADDRESS.trim()) {
    return process.env.BLOCKCHAIN_CONTRACT_ADDRESS.trim();
  }
  const deploymentPath = findExistingPath(process.env.BLOCKCHAIN_DEPLOYMENT_PATH, DEPLOYMENT_CANDIDATE_PATHS);
  if (fs.existsSync(deploymentPath)) {
    try {
      const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
      const resolved = deployment && (deployment.address || deployment.contractAddress);
      if (resolved && typeof resolved === 'string' && resolved.trim()) {
        return resolved.trim();
      }
    } catch {
      // Ignore malformed deployment file
    }
  }
  return null;
}

/**
 * Initializes ethers v6 provider, wallet/signer, and BlockchainLog contract.
 * Gracefully degrades if blockchain is disabled, offline, or not yet deployed.
 */
let connecting;
function initBlockchain() {
  if (!connecting) connecting = connect().finally(() => { connecting = null; });
  return connecting;
}

async function connect() {
  state.provider?.destroy();
  Object.assign(state, { contract: null, provider: null, signer: null, signerAddress: null, chainId: null });
  state.enabled = process.env.BLOCKCHAIN_ENABLED !== 'false';
  state.rpcUrl = process.env.BLOCKCHAIN_RPC_URL || 'http://127.0.0.1:8545';
  state.lastError = null;
  state.connected = false;

  if (!state.enabled) {
    state.initialized = true;
    state.lastError = 'Blockchain integration disabled via BLOCKCHAIN_ENABLED=false';
    return state;
  }

  try {
    const artifact = loadArtifact();
    state.abi = artifact.abi;

    const contractAddress = resolveContractAddress();
    state.contractAddress = contractAddress;
    if (!contractAddress || !ethers.isAddress(contractAddress)) {
      state.initialized = true;
      state.lastError = 'BLOCKCHAIN_CONTRACT_ADDRESS not configured or invalid';
      return state;
    }

    const provider = new ethers.JsonRpcProvider(state.rpcUrl, undefined, {
      staticNetwork: false,
    });

    state.provider = provider;
    // Fail fast on unreachable RPC during boot
    const network = await Promise.race([
      provider.getNetwork(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Blockchain RPC connection timeout')), 5000)
      ),
    ]);

    let signer = null;
    const privateKey = process.env.BLOCKCHAIN_PRIVATE_KEY;
    const allowUnlockedFallback =
      process.env.NODE_ENV !== 'production' ||
      network.chainId === 1337n ||
      process.env.BLOCKCHAIN_ALLOW_UNLOCKED_SIGNER === 'true';

    if (privateKey && privateKey.trim() !== '') {
      signer = new ethers.Wallet(privateKey.trim(), provider);
    } else if (allowUnlockedFallback) {
      // Local Ganache / dev fallback for unlocked JSON-RPC signer
      try {
        signer = await provider.getSigner(0);
      } catch {
        signer = null;
      }
    }

    const runner = signer || provider;
    const contract = new ethers.Contract(contractAddress, artifact.abi, runner);

    // Verify bytecode exists at configured address
    const code = await provider.getCode(contractAddress);
    if (!code || code === '0x') {
      throw new Error(`No contract bytecode deployed at ${contractAddress}`);
    }

    state.signer = signer;
    state.contract = contract;
    state.signerAddress = signer ? await signer.getAddress() : null;
    state.chainId = network.chainId.toString();
    state.connected = true;
    state.initialized = true;
    state.lastError = null;
  } catch (error) {
    state.connected = false;
    state.provider?.destroy();
    state.provider = null;
    state.initialized = true;
    state.contract = null;
    state.lastError = error.message;
  }

  return state;
}

function getBlockchainContext() {
  return state;
}

function isBlockchainReady() {
  return Boolean(state.enabled && state.connected && state.contract);
}

async function getBlockchainHealth() {
  if (!state.enabled) {
    return { enabled: false, connected: false, status: 'disabled' };
  }
  if (!state.connected || !state.provider || !state.contract) {
    return {
      enabled: true,
      connected: false,
      status: 'degraded',
      contractAddress: state.contractAddress,
      error: process.env.NODE_ENV === 'production' ? 'Blockchain unavailable' : state.lastError,
    };
  }
  try {
    const blockNumber = await Promise.race([
      state.provider.getBlockNumber(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('RPC timeout')), 3000)),
    ]);
    return {
      enabled: true,
      connected: true,
      status: 'up',
      chainId: state.chainId,
      blockNumber,
      contractAddress: state.contractAddress,
      signerAddress: state.signerAddress,
    };
  } catch (error) {
    state.connected = false;
    state.lastError = error.message;
    return {
      enabled: true,
      connected: false,
      status: 'degraded',
      contractAddress: state.contractAddress,
      error: process.env.NODE_ENV === 'production' ? 'Blockchain RPC unreachable' : error.message,
    };
  }
}

module.exports = {
  initBlockchain,
  getBlockchainContext,
  isBlockchainReady,
  getBlockchainHealth,
  loadArtifact,
  resolveContractAddress,
};
