# Production Readiness Review (PRR) Checklist — DATN Ecommerce Blockchain (Playbook v1.1)

> **Go/No-Go Rules:** Criteria **#6 (OIDC)**, **#7 (Private network/TLS)**, **#14 (Secrets Vault)**, and **#22 (Tested Backup/Restore)** are blocking before any production traffic. Unmet non-blocking items require recorded risk acceptance by `@NEITP`.

| # | Area | Criterion | Owner | Evidence | Status |
| :-: | :--- | :--- | :--- | :--- | :---: |
| 1 | Architecture | NFRs, ADRs, ERD, Sequence Diagrams & OpenAPI 3.0.3 | `@NEITP` | `docs/`, `backend/tests/openapi.test.js` | PASS |
| 2 | SCM | Branch protection on `main` + `CODEOWNERS` + PR template | `@NEITP` | GitHub API `protected=True`, `.github/CODEOWNERS` | PASS |
| 3 | IaC | Terraform KMS/VPC/Isolated-Data/FlowLogs/OIDC/Budget | `@NEITP` | `infra/terraform/` (Trivy scanned) | PASS |
| 4 | Container | Non-root `backend/Dockerfile` pinned by `@sha256` digest + `HEALTHCHECK` | `@NEITP` | `backend/Dockerfile` (`USER appuser`, digest pin) | PASS |
| 5 | CI/CD | SHA-pinned Actions, MySQL + Ganache + Chrome E2E | `@NEITP` | `.github/workflows/ci.yml`, `mysql-integration.yml` | PASS |
| 6 | Supply Chain | SBOM (ECMA-424 2nd ed. + ISO/IEC 5962:2026) & SLSA v1.2 Build L2 attestation | `@NEITP` | `actions/attest-build-provenance` in `devsecops.yml` | PASS |
| 7 | Security | Gitleaks + CodeQL (JS/TS) + Trivy FS/IaC/Image + `SECURITY.md` | `@NEITP` | `.github/workflows/devsecops.yml` | PASS |
| 8 | Observability | Prometheus `/metrics` + `ErrorBudgetBurnFast` | `@NEITP` | `GET /metrics`, `observability/alerts.yml` | PASS |
| 9 | SRE | SLI/SLO + k6 load test + Postmortem template | `@NEITP` | `docs/PERFORMANCE_BENCHMARK.md`, `nfr-slo.md` | PASS |
| 10 | Compliance | Dependabot (npm backend/frontend, actions, docker) + 3-layer Audit | `@NEITP` | `.github/dependabot.yml`, `audit.integration.test.js` | PASS |
