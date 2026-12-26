# Incident Response Runbook — DATN Ecommerce Blockchain

**References:** NIST SP 800-61 Rev. 3, NIST CSF 2.0, ISO 22301:2019.

- **SEV1:** Payment/JWT compromise or confirmed tampering of order ledger.
- **SEV2:** Checkout down, MySQL unreachable, or HTTP 5xx > 5%.
- **SEV3:** Blockchain RPC temporarily disconnected (orders safely queue for async resync).
- **SEV4:** Cosmetic UI or documentation defect.

```bash
curl -fsS http://127.0.0.1:8063/api/health
curl -fsS http://127.0.0.1:8063/metrics
```
Maintain 3-2-1 encrypted backups of MySQL and the deployed contract address registry.
