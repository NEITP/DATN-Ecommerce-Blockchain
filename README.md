# DATN — Hệ thống Thương mại Điện tử tích hợp Blockchain Audit Log

[![Node.js](https://img.shields.io/badge/Node.js-backend%2024.12%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18%20%2B%20Vite%206-61DAFB?logo=react&logoColor=black)](https://vitejs.dev/)
[![Solidity](https://img.shields.io/badge/Solidity-0.8.24-363636?logo=solidity&logoColor=white)](https://soliditylang.org/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)

Kho lưu trữ **Monorepo hợp nhất** (hợp nhất và tái cấu trúc toàn diện từ `FE-DATN` và `BE-DATN`) cho Đồ án Tốt nghiệp: **Xây dựng nền tảng Thương mại Điện tử tích hợp Blockchain lưu vết và kiểm chứng toàn vẹn dữ liệu (Tamper-Evident Audit Logging)**.

---

## Tính năng nổi bật

- **Cửa hàng trực tuyến (Storefront)**: Trang chủ, danh mục, lọc/sắp xếp sản phẩm, chi tiết biến thể màu sắc & kích cỡ theo tồn kho thực, giỏ hàng Redux Persist, mã giảm giá (Voucher), đánh giá 1–5 sao, bài viết Blog và gợi ý sản phẩm cá nhân hóa (Item-based Cosine Similarity + TTL Cache).
- **Thanh toán đa kênh an toàn (Server-Authoritative)**: Hỗ trợ **COD**, **VNPay (HMAC-SHA512 + IPN)** và **PayPal REST Orders v2** — toàn bộ tính giá, áp voucher, trừ/hoàn tồn kho thực thi phía Backend trong Database Transaction có khóa dòng (`SELECT ... FOR UPDATE`).
- **Trò chuyện thời gian thực (Realtime Support Chat)**: Socket.IO xác thực bằng JWT, cô lập theo từng phòng chat (`room:<id>`), sử dụng duy nhất một kết nối `SocketContext`.
- **Trang Quản trị (Admin Dashboard & RBAC)**: Phân quyền chặt chẽ 4 vai trò (`Admin R1`, `Staff R4`, `Shipper R3`, `Customer R2`), quản lý sản phẩm/biến thể/ảnh upload multipart, phiếu nhập kho tự động cập nhật tồn kho, quản lý đơn hàng, thống kê doanh thu/lợi nhuận/tồn kho bằng Chart.js v4 và xuất báo cáo CSV/Excel an toàn.
- **Kiểm toán Blockchain chống sửa đổi dữ liệu**:
  - Smart Contract [`BlockchainLog.sol`](./blockchain/contracts/BlockchainLog.sol) có phân quyền `Ownable` / `authorizedWriters`, dùng `bytes32` + `indexed` events, chống trùng $O(1)$ qua `hashExists` và hỗ trợ ghi theo lô (`addLogBatch`).
  - Sequelize Audit Hook tự động băm **Canonical JSON Snapshot** của 10 bảng nghiệp vụ trọng yếu nối chuỗi `previousHash`, đồng bộ bất đồng bộ theo hàng đợi `PENDING → SYNCED` bằng `ethers` v6.
  - Tính năng **Kiểm tra toàn vẹn 3 lớp** trực tiếp trên giao diện Admin (`GET /api/blockchain/verify/:id`) giúp chứng minh phát hiện chỉnh sửa trái phép DB khi bảo vệ đồ án.

---

## Cấu trúc thư mục

```text
DATN-Ecommerce-Blockchain/
├── blockchain/            # Smart Contract Solidity, biên dịch solc, deploy ethers v6 & unit test
├── backend/               # Node.js Express API (CommonJS thuần), 23 models MySQL, migrations, seeders & tests
├── frontend/              # React 18 + Vite 6 + Dart Sass + React Router v6 + Bootstrap 5
├── docs/                  # Bộ tài liệu kỹ thuật chi tiết phục vụ đồ án tốt nghiệp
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
```

**Lưu ý:** MySQL chỉ dùng các mật khẩu khởi tạo khi volume dữ liệu còn trống. Với volume đã tồn tại, đổi mật khẩu trong MySQL theo quy trình quản trị rồi cập nhật `.env` tương ứng; sao lưu dữ liệu trước khi thao tác. Không xóa volume nếu cần giữ dữ liệu. Cổng MySQL và Ganache chỉ được bind tới localhost trên máy host.

**Ganache:** Mạng trong Compose chỉ dành cho phát triển; mnemonic mặc định là công khai. Không dùng cho production hoặc tài sản thật.

Sau khi khởi động thành công:
- **Storefront & Admin UI:** `http://localhost:5000` (Admin tại `http://localhost:5000/admin`)
- **Backend API & Healthcheck:** `http://localhost:8063/api/health`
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

Toàn bộ tài liệu phân tích, thiết kế và hướng dẫn vận hành được đặt trong thư mục [`docs/`](./docs/):

1. **[Tài liệu Kỹ thuật Tổng thể (`docs/TECHNICAL_DOCUMENTATION.md`)](./docs/TECHNICAL_DOCUMENTATION.md)** — Kiến trúc hệ thống, luồng nghiệp vụ (Mermaid), so sánh trước & sau cải tiến phục vụ bảo vệ đồ án.
2. **[Thiết kế Cơ sở dữ liệu (`docs/DATABASE_DESIGN.md`)](./docs/DATABASE_DESIGN.md)** — Sơ đồ ERD, mô tả 23 bảng dữ liệu, khóa ngoại, unique/composite index và chuẩn hóa tồn kho.
3. **[Đặc tả API & Socket.IO (`docs/API_SPECIFICATION.md`)](./docs/API_SPECIFICATION.md)** — Danh sách toàn bộ REST endpoints, ma trận phân quyền RBAC và giao thức Socket.IO.
4. **[Kiến trúc Blockchain (`docs/BLOCKCHAIN_ARCHITECTURE.md`)](./docs/BLOCKCHAIN_ARCHITECTURE.md)** — Thiết kế `BlockchainLog.sol`, thuật toán băm Canonical JSON Hash Chain, đồng bộ gia tăng $O(K)$ và kịch bản demo phát hiện giả mạo.
5. **[Triển khai & Nhật ký Bảo mật (`docs/DEPLOYMENT_AND_SECURITY.md`)](./docs/DEPLOYMENT_AND_SECURITY.md)** — Bảng tổng hợp 11+ nhóm lỗ hổng bảo mật đã khắc phục (P0–P3) và hướng dẫn triển khai Docker/Production.

---

## Ghi chú bảo mật

- Không bao giờ commit file `.env` hoặc khóa bí mật lên Git.
- Nếu dự án trước đây từng commit khóa thật (JWT secret, VNPay secret, PayPal client secret, Infura key, Firebase key), hãy thực hiện **xoay vòng (rotate) toàn bộ khóa** trước khi đưa vào môi trường thực tế.
