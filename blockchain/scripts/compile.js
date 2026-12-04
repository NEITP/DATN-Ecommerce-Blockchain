'use strict';

const fs = require('fs');
const path = require('path');
const solc = require('solc');

const contractPath = path.join(__dirname, '..', 'contracts', 'BlockchainLog.sol');
const outputDir = path.join(__dirname, '..', 'artifacts');
const outputPath = path.join(outputDir, 'BlockchainLog.json');

function compile() {
  const source = fs.readFileSync(contractPath, 'utf8');

  const input = {
    language: 'Solidity',
    sources: {
      'BlockchainLog.sol': { content: source },
    },
    settings: {
      evmVersion: 'paris',
      optimizer: {
        enabled: true,
        runs: 200,
      },
      outputSelection: {
        '*': {
          '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object'],
        },
      },
    },
  };

  const output = JSON.parse(solc.compile(JSON.stringify(input)));

  if (output.errors) {
    const errors = output.errors.filter((e) => e.severity === 'error');
    const warnings = output.errors.filter((e) => e.severity !== 'error');
    warnings.forEach((w) => console.warn('[solc warning]', w.formattedMessage));
    if (errors.length > 0) {
      errors.forEach((e) => console.error('[solc error]', e.formattedMessage));
      process.exit(1);
    }
  }

  const compiled = output.contracts['BlockchainLog.sol'].BlockchainLog;
  const artifact = {
    contractName: 'BlockchainLog',
    compilerVersion: solc.version(),
    compiledAt: new Date().toISOString(),
    abi: compiled.abi,
    bytecode: '0x' + compiled.evm.bytecode.object,
  };

  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(artifact, null, 2), 'utf8');
  console.log(`Compiled BlockchainLog successfully -> ${outputPath}`);
  return artifact;
}

if (require.main === module) {
  compile();
}

module.exports = { compile };
