'use strict';

/**
 * Quantitative Benchmark Orchestrator:
 * Compares matched k6 mixed e-commerce workloads under two modes:
 *   1. Blockchain OFF (BLOCKCHAIN_ENABLED=false, SKIP_BLOCKCHAIN_AUDIT=true)
 *   2. Blockchain ON  (BLOCKCHAIN_ENABLED=true,  SKIP_BLOCKCHAIN_AUDIT=false, real Ganache batch anchoring)
 *
 * Also measures async batch anchoring throughput and on-chain gas cost per log.
 *
 * Usage:
 *   K6_BIN=/path/to/k6 TEST_RPC_URL=http://127.0.0.1:18545 node benchmarks/run-benchmark.js
 */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { spawnSync } = require('node:child_process');
const { createRequire } = require('node:module');

const backendReq = createRequire(path.resolve(__dirname, '../backend/package.json'));
const blockchainReq = createRequire(path.resolve(__dirname, '../blockchain/package.json'));

function metricVal(metrics, name, stat) {
  const m = metrics?.[name];
  if (!m) return null;
  const val = m.values ? m.values[stat] : m[stat];
  return typeof val === 'number' ? Math.round(val * 100) / 100 : null;
}

async function runMode(modeName, { blockchainEnabled, skipAudit, k6Bin, rpcUrl, duration, readVus, writeVus }) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), `eiser-bench-${modeName}-`));
  const summaryPath = path.join(tempDir, 'k6-summary.json');
  const deployPath = path.join(tempDir, 'deployment.json');

  // Spawn isolated backend process for clean module state per mode
  const env = {
    ...process.env,
    NODE_ENV: 'test',
    DISABLE_RATE_LIMIT: 'true',
    BLOCKCHAIN_ENABLED: String(blockchainEnabled),
    SKIP_BLOCKCHAIN_AUDIT: String(skipAudit),
    BLOCKCHAIN_RPC_URL: rpcUrl || 'http://127.0.0.1:8545',
    BLOCKCHAIN_CONTRACT_ADDRESS: '',
    BLOCKCHAIN_PRIVATE_KEY: '',
    BLOCKCHAIN_DEPLOYMENT_PATH: deployPath,
    BLOCKCHAIN_SYNC_BATCH_SIZE: '50',
  };

  if (blockchainEnabled) {
    process.env.BLOCKCHAIN_DEPLOYMENT_PATH = deployPath;
    const { deploy } = blockchainReq('./scripts/deploy');
    await deploy({ rpcUrl: env.BLOCKCHAIN_RPC_URL });
  }

  // Launch ephemeral Express server in a child script so each mode gets fresh env & DB pool
  const runnerScript = path.join(tempDir, 'bench-server.cjs');
  fs.writeFileSync(
    runnerScript,
    `
const { once } = require('node:events');
const path = require('node:path');
const be = require('node:module').createRequire(${JSON.stringify(path.resolve(__dirname, '../backend/package.json'))});
const app = be('./src/app');
const db = be('./src/models');
const { signAccessToken } = be('./src/utils/jwt');
const { syncPendingLogs } = be('./src/workers/blockchainSyncWorker');
const { getBlockchainContext } = be('./src/config/blockchain');
const { overview } = be('./src/services/auditDashboard');

(async () => {
  const demoUsers = await db.User.findAll({ where: { roleId: 'R2' }, limit: 12, order: [['id', 'ASC']] });
  const actors = [];
  for (const u of demoUsers) {
    const addr = await db.AddressUser.findOne({ where: { userId: u.id } })
      || await db.AddressUser.create({ userId: u.id, shipName: 'Bench ' + u.id, shipAdress: 'Hanoi' });
    actors.push({ userId: u.id, addressId: addr.id, token: signAccessToken(u) });
  }
  const ship = await db.TypeShip.findOne({ order: [['id', 'ASC']] });
  const products = await db.Product.findAll({ where: { statusId: 'S1' }, limit: 20, raw: true });
  const sizes = await db.ProductDetailSize.findAll({ limit: 20, order: [['id', 'ASC']] });
  // Ensure generous synthetic stock for high-throughput checkout benchmark
  for (const s of sizes) {
    if (Number(s.stock) < 50000) await s.update({ stock: 50000 }, { skipAudit: true });
  }
  // Pre-sync any historical seeded PENDING logs before starting the timed k6 benchmark
  if (process.env.BLOCKCHAIN_ENABLED === 'true') {
    await syncPendingLogs({ maxBatches: 200 });
  }
  const maxLogIdBefore = (await db.BlockchainLog.max('id')) || 0;
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  console.log('READY:' + JSON.stringify({
    baseUrl: 'http://127.0.0.1:' + port,
    actors,
    userId: actors[0]?.userId || 1,
    typeShipId: ship.id,
    sizeIds: sizes.map(s => s.id),
    productIds: products.map(p => p.id),
    maxLogIdBefore,
  }));

  process.stdin.setEncoding('utf8');
  process.stdin.on('data', async (chunk) => {
    if (chunk.includes('SYNC_AND_EXIT')) {
      let syncMetrics = null;
      if (process.env.BLOCKCHAIN_ENABLED === 'true') {
        const freshLogs = await db.BlockchainLog.count({ where: { id: { [db.Sequelize.Op.gt]: maxLogIdBefore } } });
        const t0 = Date.now();
        const res = await syncPendingLogs({ maxBatches: 200 });
        const elapsedMs = Date.now() - t0;
        const [freshStats] = await db.sequelize.query(
          'SELECT COUNT(*) AS cnt, AVG(GREATEST(0, TIMESTAMPDIFF(MICROSECOND, createdAt, syncedAt))) / 1000000 AS avgLag, CAST(SUM(gas) AS CHAR) AS gasUsed FROM (SELECT txHash, MAX(gasUsed) AS gas, MIN(createdAt) AS createdAt, MAX(syncedAt) AS syncedAt FROM blockchainlogs WHERE id > ? AND syncStatus = "SYNCED" AND txHash IS NOT NULL GROUP BY txHash) t',
          { replacements: [maxLogIdBefore], type: db.Sequelize.QueryTypes.SELECT }
        );
        const gasUsed = Number(freshStats?.gasUsed || 0);
        syncMetrics = {
          freshAuditLogsCreated: freshLogs,
          syncedLogs: res.synced,
          failedLogs: res.failed,
          txCount: res.txHashes?.length || 0,
          syncDurationMs: elapsedMs,
          logsPerSec: elapsedMs > 0 ? Math.round((res.synced / (elapsedMs / 1000)) * 100) / 100 : 0,
          totalGasUsed: String(gasUsed),
          gasPerLog: res.synced > 0 && gasUsed > 0 ? Math.round(gasUsed / res.synced) : 0,
          avgSyncLagSeconds: freshStats?.avgLag != null ? Math.round(Number(freshStats.avgLag) * 1000) / 1000 : null,
        };
      }
      const pendingAfter = await db.BlockchainLog.count({ where: { syncStatus: 'PENDING' } });
      console.log('METRICS:' + JSON.stringify({ syncMetrics, pendingAfter }));
      getBlockchainContext().provider?.destroy();
      server.close();
      await db.sequelize.close();
      process.exit(0);
    }
  });
})().catch(err => { console.error(err); process.exit(1); });
`
  );

  const { spawn } = require('node:child_process');
  const child = spawn(process.execPath, [runnerScript], { env, stdio: ['pipe', 'pipe', 'pipe'] });
  let readyInfo = null;
  let finalMetrics = null;
  let stderrBuf = '';

  const readyPromise = new Promise((resolve, reject) => {
    let stdoutBuf = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdoutBuf += chunk;
      for (const line of stdoutBuf.split('\n')) {
        if (line.startsWith('READY:')) {
          readyInfo = JSON.parse(line.slice('READY:'.length));
          resolve(readyInfo);
        } else if (line.startsWith('METRICS:')) {
          finalMetrics = JSON.parse(line.slice('METRICS:'.length));
        }
      }
    });
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (d) => {
      stderrBuf += d;
    });
    child.on('exit', (code) => {
      if (!readyInfo) reject(new Error(`Bench server exited early (${code}): ${stderrBuf}`));
    });
  });

  await readyPromise;

  const k6Script = path.resolve(__dirname, 'k6/ecommerce-load.js');
  const k6Res = spawnSync(
    k6Bin,
    ['run', '--summary-export', summaryPath, k6Script],
    {
      env: {
        ...process.env,
        BASE_URL: readyInfo.baseUrl,
        ACTORS_JSON: JSON.stringify(readyInfo.actors),
        USER_ID: String(readyInfo.userId),
        TYPESHIP_ID: String(readyInfo.typeShipId),
        SIZE_IDS: readyInfo.sizeIds.join(','),
        PRODUCT_IDS: readyInfo.productIds.join(','),
        READ_VUS: String(readVus),
        WRITE_VUS: String(writeVus),
        DURATION: duration,
      },
      encoding: 'utf8',
    }
  );

  const exitPromise = once(child, 'exit');
  child.stdin.write('SYNC_AND_EXIT\n');
  await exitPromise;

  if (!fs.existsSync(summaryPath)) {
    throw new Error(`k6 failed (${k6Res.status}): ${k6Res.stderr || k6Res.stdout}`);
  }

  const raw = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
  const m = raw.metrics || {};

  fs.rmSync(tempDir, { recursive: true, force: true });

  return {
    mode: modeName,
    blockchainEnabled,
    skipAudit,
    k6ExitCode: k6Res.status,
    requests: {
      total: metricVal(m, 'http_reqs', 'count'),
      rps: metricVal(m, 'http_reqs', 'rate'),
      httpFailRate: metricVal(m, 'http_req_failed', 'value'),
      appErrorRate: metricVal(m, 'app_error_rate', 'value'),
    },
    latencyMs: {
      overallAvg: metricVal(m, 'http_req_duration', 'avg'),
      overallP50: metricVal(m, 'http_req_duration', 'med'),
      overallP95: metricVal(m, 'http_req_duration', 'p(95)'),
      catalogP95: metricVal(m, 'catalog_browse_ms', 'p(95)'),
      detailP95: metricVal(m, 'product_detail_ms', 'p(95)'),
      recommendP95: metricVal(m, 'recommend_ms', 'p(95)'),
      checkoutAvg: metricVal(m, 'order_checkout_ms', 'avg'),
      checkoutP50: metricVal(m, 'order_checkout_ms', 'med'),
      checkoutP95: metricVal(m, 'order_checkout_ms', 'p(95)'),
      checkoutCount: metricVal(m, 'order_checkout_ms', 'count'),
    },
    syncMetrics: finalMetrics?.syncMetrics || null,
  };
}

async function main() {
  const k6Bin = process.env.K6_BIN || 'k6';
  const rpcUrl = process.env.TEST_RPC_URL || 'http://127.0.0.1:8545';
  const duration = process.env.BENCH_DURATION || '15s';
  const readVus = Number(process.env.BENCH_READ_VUS || 12);
  const writeVus = Number(process.env.BENCH_WRITE_VUS || 4);

  const offResult = await runMode('blockchain_off', {
    blockchainEnabled: false,
    skipAudit: true,
    k6Bin,
    rpcUrl,
    duration,
    readVus,
    writeVus,
  });

  const onResult = await runMode('blockchain_on', {
    blockchainEnabled: true,
    skipAudit: false,
    k6Bin,
    rpcUrl,
    duration,
    readVus,
    writeVus,
  });

  const checkoutDeltaMs =
    onResult.latencyMs.checkoutP50 != null && offResult.latencyMs.checkoutP50 != null
      ? Math.round((onResult.latencyMs.checkoutP50 - offResult.latencyMs.checkoutP50) * 100) / 100
      : null;

  const output = {
    timestamp: new Date().toISOString(),
    config: { duration, readVus, writeVus, rpcUrl },
    blockchainOff: offResult,
    blockchainOn: onResult,
    comparison: {
      checkoutP50DeltaMs: checkoutDeltaMs,
      overallRpsRatio:
        offResult.requests.rps > 0
          ? Math.round((onResult.requests.rps / offResult.requests.rps) * 1000) / 1000
          : null,
    },
  };

  console.log(JSON.stringify(output, null, 2));
  if (process.env.BENCH_OUT) {
    fs.writeFileSync(process.env.BENCH_OUT, JSON.stringify(output, null, 2));
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[benchmark] Failed:', err);
    process.exit(1);
  });
}
