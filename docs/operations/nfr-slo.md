# NFR, SLI/SLO & Error Budget — DATN Ecommerce Blockchain

| Category | Target | Measurement |
| :--- | :--- | :--- |
| Availability | 99.9% (~43.2 min/30d budget) | `/api/health`, Prometheus `up` |
| API Latency (p95) | <= 300 ms | `benchmarks/k6/ecommerce-load.js` |
| Audit Verification | Honest 3-layer verification (fail-closed when RPC offline) | `backend/tests/audit.integration.test.js` |
| Order Stock Expiry | Automatic reservation release after 30 min | `backend/tests/expiry.integration.test.js` |
| RPO / RTO | RPO: MySQL binlog / daily snapshot; RTO: < 15 min | 3-2-1 MySQL + contract deployment registry |
