# DATN — Hệ thống Thương mại Điện tử tích hợp Blockchain Audit Log

[![Node.js](https://img.shields.io/badge/Node.js-backend%2024.12%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18%20%2B%20Vite%206-61DAFB?logo=react&logoColor=black)](https://vitejs.dev/)
[![Solidity](https://img.shields.io/badge/Solidity-0.8.24-363636?logo=solidity&logoColor=white)](https://soliditylang.org/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)

Kho lưu trữ **Monorepo hợp nhất** (hợp nhất và tái cấu trúc toàn diện từ `FE-DATN` và `BE-DATN`) cho Đồ án Tốt nghiệp: **Xây dựng nền tảng Thương mại Điện tử tích hợp Blockchain lưu vết và kiểm chứng toàn vẹn dữ liệu (Tamper-Evident Audit Logging)**.

---

## Tính năng nổi bật

- **Cửa hàng trực tuyến (Storefront)**: Giao diện editorial responsive (Desktop + Mobile 375px), tìm kiếm tức thời không dấu, bộ lọc kết hợp đa tiêu chí (danh mục, thương hiệu, kích cỡ, khoảng giá, còn hàng, giảm giá), Wishlist & Lịch sử đã xem cô lập theo từng tài khoản, hành trình theo dõi đơn hàng trực quan với mốc thời gian thực, và **Hệ thống gợi ý sản phẩm lai (Hybrid Recommender)** kết hợp lịch sử mua hàng + đánh giá + Shrinkage Item-CF + độ tương đồng nội dung.
- **Thanh toán đa kênh an toàn (Server-Authoritative)**: Hỗ trợ **COD**, **VNPay (HMAC-SHA512 + IPN)** và **PayPal REST Orders v2** — toàn bộ tính giá, áp voucher, trừ/hoàn tồn kho thực thi phía Backend trong Database Transaction có khóa dòng (`SELECT ... FOR UPDATE`), kèm cơ chế tự động hoàn kho và hoàn voucher sau 30 phút cho đơn thanh toán online bị bỏ dở.
- **Trò chuyện thời gian thực (Realtime Support Chat)**: Socket.IO xác thực bằng JWT, cô lập theo từng phòng chat (`room:<id>`), sử dụng duy nhất một kết nối `SocketContext`.
- **Trang Quản trị (Admin Dashboard & RBAC)**: Phân quyền chặt chẽ 4 vai trò (`Admin R1`, `Staff R4`, `Shipper R3`, `Customer R2`), quản lý sản phẩm/biến thể/ảnh upload multipart, phiếu nhập kho tự động cập nhật tồn kho, quản lý đơn hàng, thống kê doanh thu/lợi nhuận/tồn kho bằng Chart.js v4 và xuất báo cáo CSV/Excel an toàn.
- **Kiểm toán Blockchain chống sửa đổi dữ liệu**:
  - Smart Contract [`BlockchainLog.sol`](./blockchain/contracts/BlockchainLog.sol) có phân quyền `Ownable` / `authorizedWriters`, dùng `bytes32` + `indexed` events, chống trùng $O(1)$ qua `hashExists` và hỗ trợ ghi theo lô (`addLogBatch`).
  - Sequelize Audit Hook tự động băm **Canonical JSON Snapshot** của 10 bảng nghiệp vụ trọng yếu nối chuỗi `previousHash`, đồng bộ bất đồng bộ theo hàng đợi `PENDING → SYNCED` bằng `ethers` v6.
  - Dashboard Blockchain Realtime trên giao diện Admin (`/admin/BlockchainLogDB`) theo dõi trạng thái RPC, tốc độ ghi, độ trễ đồng bộ, chi phí Gas theo giao dịch, timeline lịch sử từng đơn hàng, tự động đồng bộ bù khi RPC kết nối lại và **Kiểm tra toàn vẹn 3 lớp (`VERIFIED` / `UNCONFIRMED` / `MISMATCH`)**.
- **Chuẩn hóa API & Đánh giá Định lượng**: Đặc tả **OpenAPI 3.0.3** đầy đủ 139 endpoints kèm Swagger Explorer tại `/api/docs`, bộ benchmark tải **k6** so sánh hiệu năng bật/tắt Blockchain, và bộ script đánh giá chất lượng gợi ý (`eval:recommender`) + demo phát hiện chỉnh sửa dữ liệu (`demo:tamper`).

---

## Cấu trúc thư mục

```text
DATN-Ecommerce-Blockchain/
├── blockchain/            # Smart Contract Solidity, biên dịch solc, deploy ethers v6 (tái sử dụng contract) & test
├── backend/               # Node.js Express API, 23 models MySQL, migrations, seed:demo, OpenAPI 3.0.3 & tests
├── frontend/              # React 18 + Vite 6 + Dart Sass + Storefront/Admin UI & Playwright E2E
├── benchmarks/            # Kịch bản k6 load testing & orchestrator so sánh hiệu năng Blockchain ON vs OFF
├── docs/                  # Bộ tài liệu kỹ thuật, sơ đồ Mermaid, OpenAPI JSON, Benchmark & Kịch bản bảo vệ
├── docker-compose.yml     # Dựng đồng bộ MySQL + Ganache + Deploy Contract + Backend + Frontend
└── .env.example           # Mẫu biến môi trường (không chứa thông tin bí mật)
```

---

## Khởi chạy nhanh với Docker Compose (1 lệnh)

```bash
# 1. Tạo file biến môi trường từ mẫu
cp .env.example .env
# Sửa .env: đặt SEED_ADMIN_EMAIL và SEED_ADMIN_PASSWORD (ít nhất 12 ký tự) trước khi khởi chạy.
# Đặt MYSQL_ROOT_PASSWORD và DB_PASSWORD riêng, mạnh; đặt JWT_SECRET ngẫu nhiên tối thiểu 32 ký tự.
# Có thể tạo từng giá trị bằng `openssl rand -hex 32`; không đưa .env vào Git.

# 2. Khởi chạy toàn bộ 5 dịch vụ (MySQL, Ganache, Contract Deployer, Backend, Frontend)
docker compose up --build -d

# 3. Chạy migration và nạp dữ liệu khởi tạo lần đầu
docker compose exec backend npm run migrate
docker compose exec backend npm run seed
# (Tùy chọn) Nạp bộ dữ liệu demo gồm 120 sản phẩm, 96 đơn hàng, 162 đánh giá, 8 voucher:
docker compose exec backend npm run seed:demo
```

**Lưu ý:** MySQL chỉ dùng các mật khẩu khởi tạo khi volume dữ liệu còn trống. Với volume đã tồn tại, đổi mật khẩu trong MySQL theo quy trình quản trị rồi cập nhật `.env` tương ứng; sao lưu dữ liệu trước khi thao tác. Không xóa volume nếu cần giữ dữ liệu. Cổng MySQL và Ganache chỉ được bind tới localhost trên máy host.

**Ganache:** Mạng trong Compose chỉ dành cho phát triển; mnemonic mặc định là công khai. Không dùng cho production hoặc tài sản thật.

Sau khi khởi động thành công:
- **Storefront & Admin UI:** `http://localhost:5000` (Admin tại `http://localhost:5000/admin`)
- **Backend API & Healthcheck:** `http://localhost:8063/api/health`
- **Swagger / OpenAPI 3.0.3 Explorer:** `http://localhost:8063/api/docs` (spec JSON tại `/api/docs/openapi.json`)
- **Local Blockchain (Ganache RPC):** `http://127.0.0.1:8545`
- **Tài khoản Admin:** đặt `SEED_ADMIN_EMAIL` và `SEED_ADMIN_PASSWORD` (ít nhất 12 ký tự) trước khi seed; không có mật khẩu mặc định. `SEED_CHAT_ADMIN_EMAIL` tùy chọn, dùng cùng mật khẩu.

---

## Chạy phát triển cục bộ

Backend cần Node.js >= 24.12.0 do yêu cầu của các phụ thuộc Firebase; CI và image backend dùng Node 24. Frontend và blockchain được kiểm thử với Node 20 trong CI.

### 1. Biên dịch & kiểm thử Smart Contract (`blockchain/`)
```bash
cd blockchain
npm install
npm run compile
npm test
# Nếu đã bật Ganache tại http://127.0.0.1:8545:
npm run deploy
```

### 2. Chạy Backend API (`backend/`)
```bash
cd backend
cp .env.example .env    # Cập nhật thông số MySQL & JWT_SECRET
npm install
npm run migrate
npm run seed
npm test                # Kiểm tra JWT, RBAC, hash chain, VNPay, giỏ hàng, giá và HTTP
npm run dev             # Khởi chạy ở http://localhost:8063
```
**Kiểm thử tích hợp MySQL** được bỏ qua mặc định. CI tạo MySQL tạm, chạy migration một lần và seed hai lần, rồi kiểm tra đăng nhập, phân quyền và đặt hàng trên Chrome.

Để chạy cục bộ, dùng cơ sở dữ liệu thử nghiệm riêng và đặt `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME_TEST`, `JWT_SECRET`, `SEED_ADMIN_EMAIL` và `SEED_ADMIN_PASSWORD`. Trong Bash:

```bash
cd backend
NODE_ENV=test npx sequelize-cli db:migrate --env test
NODE_ENV=test npx sequelize-cli db:seed:all --env test
NODE_ENV=test RUN_MYSQL_INTEGRATION=1 node --test tests/mysql.integration.test.js
```

### 3. Chạy Frontend (`frontend/`)
```bash
cd frontend
cp .env.example .env    # Mặc định VITE_BACKEND_URL=http://localhost:8063
npm install
npm test       # Kiểm thử các tiện ích frontend
npm run dev             # Khởi chạy Vite Dev Server ở http://localhost:5000
npm run build           # Đóng gói production vào frontend/dist/
```

**Kiểm thử đặt hàng trên Chrome** dùng bản build frontend, API Express và MySQL 8. Cài sẵn Google Chrome, cài các gói của cả backend và frontend, rồi chạy migration và seed trên **database thử nghiệm dùng một lần** như mục 2. Bài kiểm thử tạo dữ liệu mẫu và nhật ký kiểm toán trong database này. Giữ các biến kết nối ở mục 2 trong môi trường, đặt `DB_NAME_TEST` và bỏ `DATABASE_URL`. Từ thư mục `frontend/`, chạy trong Bash

```bash
VITE_BACKEND_URL='' npm run build
NODE_ENV=test RUN_MYSQL_INTEGRATION=1 npm run test:checkout
```

Bài kiểm thử đối chiếu tổng tiền từ giỏ hàng đến lịch sử đơn COD, kiểm tra hoàn kho và voucher khi hủy đơn, và xác nhận cả ba phương thức thanh toán đều từ chối giỏ đã thay đổi. Không có giao dịch qua cổng thanh toán thật.

---

## Bộ Tài liệu Kỹ thuật (Đồ án Tốt nghiệp)

Toàn bộ tài liệu phân tích, thiết kế, thực nghiệm và kịch bản bảo vệ được đặt trong thư mục [`docs/`](./docs/):

1. **[Tài liệu Kỹ thuật Tổng thể (`docs/TECHNICAL_DOCUMENTATION.md`)](./docs/TECHNICAL_DOCUMENTATION.md)** — Kiến trúc hệ thống, luồng nghiệp vụ và so sánh trước/sau cải tiến.
2. **[Sơ đồ Kiến trúc & Quy trình (`docs/ARCHITECTURE_DIAGRAMS.md`)](./docs/ARCHITECTURE_DIAGRAMS.md)** — Tổng hợp đầy đủ sơ đồ Mermaid: System Architecture, ERD 23 bảng, Sequence Diagrams (Checkout/Expiry, Blockchain Sync/Recovery, 3-Layer Tamper Verification) và Hybrid Recommender Pipeline.
3. **[Thiết kế Cơ sở dữ liệu (`docs/DATABASE_DESIGN.md`)](./docs/DATABASE_DESIGN.md)** — Sơ đồ ERD, mô tả 23 bảng dữ liệu, khóa ngoại, index và cấu trúc `blockchainlogs`.
4. **[Đặc tả API & OpenAPI 3.0.3 (`docs/API_SPECIFICATION.md`](./docs/API_SPECIFICATION.md) · [`docs/openapi.json`](./docs/openapi.json))** — Danh sách đầy đủ 139 REST endpoints, ma trận phân quyền RBAC và đặc tả OpenAPI 3.0.3 chuẩn Swagger.
5. **[Kiến trúc Blockchain (`docs/BLOCKCHAIN_ARCHITECTURE.md`)](./docs/BLOCKCHAIN_ARCHITECTURE.md)** — Thiết kế `BlockchainLog.sol`, Canonical JSON Hash Chain, tối ưu chống deadlock post-commit micro-batch, đồng bộ gia tăng $O(K)$ và kiểm chứng 3 lớp.
6. **[Báo cáo Thực nghiệm & Hiệu năng (`docs/PERFORMANCE_BENCHMARK.md`)](./docs/PERFORMANCE_BENCHMARK.md)** — Kết quả đo tải k6 (so sánh Bật/Tắt Blockchain, tối ưu deadlock, chi phí Gas) và đánh giá chất lượng Hybrid Recommender so với Baseline.
7. **[Triển khai & Nhật ký Bảo mật (`docs/DEPLOYMENT_AND_SECURITY.md`)](./docs/DEPLOYMENT_AND_SECURITY.md)** — Bảng tổng hợp 11+ nhóm lỗ hổng bảo mật đã khắc phục (P0–P3) và hướng dẫn triển khai Docker/Production.
8. **[Kịch bản Bảo vệ Đồ án (`docs/THESIS_DEFENSE_RUNBOOK.md`)](./docs/THESIS_DEFENSE_RUNBOOK.md)** — Hướng dẫn chuẩn bị môi trường demo, kịch bản trình diễn trực tiếp 12 phút (gồm demo phát hiện sửa dữ liệu `demo:tamper`) và bộ câu hỏi hội đồng.

---

## Ghi chú bảo mật

- Không bao giờ commit file `.env` hoặc khóa bí mật lên Git.
- Nếu dự án trước đây từng commit khóa thật (JWT secret, VNPay secret, PayPal client secret, Infura key, Firebase key), hãy thực hiện **xoay vòng (rotate) toàn bộ khóa** trước khi đưa vào môi trường thực tế.
