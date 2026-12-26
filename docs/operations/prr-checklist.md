# Production Readiness Review (PRR) Checklist — DATN Ecommerce Blockchain

| # | Area | Criterion | Status |
| :-: | :--- | :--- | :---: |
| 1 | Architecture | NFRs, ADRs, ERD, Sequence Diagrams & OpenAPI 3.0.3 | PASS |
| 2 | SCM | Branch protection on `main` + `CODEOWNERS` + PR template | PASS |
| 3 | IaC | Terraform KMS/VPC/Isolated-Data/FlowLogs/OIDC/Budget | PASS |
| 4 | Container | Non-root `backend/Dockerfile` + `HEALTHCHECK` | PASS |
| 5 | CI/CD | SHA-pinned Actions, MySQL + Ganache + Chrome E2E | PASS |
| 6 | Supply Chain | CycloneDX (ECMA-424) + SPDX (ISO 5962) SBOM on CI | PASS |
| 7 | Security | Gitleaks + CodeQL (JS/TS) + Trivy FS/IaC/Image + `SECURITY.md` | PASS |
| 8 | Observability | Prometheus `/metrics` + `observability/` alerts | PASS |
| 9 | SRE | SLI/SLO + k6 load test + Postmortem template | PASS |
| 10 | Compliance | Dependabot (npm backend/frontend, actions, docker) + 3-layer Audit | PASS |
