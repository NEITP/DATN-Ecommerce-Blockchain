# ADR-0001: Hybrid MySQL + Blockchain 3-Layer Audit & Fail-Closed Security

- **Status:** Accepted
- **Date:** 2026-12-26
- **Standards:** ISO/IEC/IEEE 32675:2022, OWASP ASVS v5.0.0, NIST SP 800-218

## Decision
Persist transactional orders in MySQL while anchoring SHA-256 audit hashes onto a smart contract (`BlockchainLog.sol`) via an asynchronous retry worker, exposing real 3-layer verification without ever claiming success when RPC is disconnected. Expose Prometheus telemetry on `GET /metrics` outside `/api/*` so OpenAPI 3.0.3 contracts remain unchanged.
