# Tài liệu Kỹ thuật Hệ thống — Nền tảng Thương mại Điện tử tích hợp Blockchain Audit Log

> **Phiên bản:** 2.0 (Monorepo chuẩn hóa & bảo mật toàn diện)  
> **Phạm vi:** Đồ án Tốt nghiệp (DATN) — Thương mại Điện tử (Full-stack E-Commerce) kết hợp lưu vết kiểm toán toàn vẹn dữ liệu trên Blockchain (Ethereum/EVM).

---

## 1. Bối cảnh & Mục tiêu kỹ thuật

Hệ thống gốc được tách thành hai kho mã nguồn độc lập (`FE-DATN` và `BE-DATN`), sử dụng bộ công cụ đã ngừng bảo trì (`react-scripts 4`, `node-sass 6`, `babel-node`, `jQuery 3.2.1`, `paypal-rest-sdk`, `truffle`) và tồn tại nhiều lỗ hổng nghiêm trọng về phân quyền, thanh toán, quản lý tồn kho và thiết kế Smart Contract.

Phiên bản **2.0 (`DATN-Ecommerce-Blockchain`)** tái cấu trúc toàn bộ dự án thành một **Monorepo thống nhất** nhằm đáp ứng 5 mục tiêu kỹ thuật cốt lõi:

1. **An toàn & Bảo mật theo chuẩn thực tế (Security by Design)**: Loại bỏ hoàn toàn các lỗ hổng OWASP Top 10 (Mass Assignment, IDOR/BOLA, Payment Bypass, Stored XSS, Secret Leakage, Token Misconfiguration).
2. **Toàn vẹn dữ liệu nghiệp vụ (ACID & Server-Authoritative)**: Mọi tính toán tiền hàng, giảm giá, trừ/hoàn kho và đối soát cổng thanh toán đều thực thi phía Backend trong Database Transaction có khóa dòng (`SELECT ... FOR UPDATE`).
3. **Kiểm toán Blockchain thực chất (Tamper-Evident Audit Trail)**: Băm toàn bộ **Canonical JSON Snapshot** của bản ghi kết hợp **Hash Chain** (`previousHash`) và neo lên Smart Contract có phân quyền (`onlyAuthorized`), hỗ trợ kiểm chứng 3 lớp ngay trên giao diện Admin.
4. **Hiệu năng & Khả năng mở rộng**: Loại bỏ N+1 Query, thay thuật toán đồng bộ Blockchain $O(N \times M)$ bằng hàng đợi gia tăng $O(K)$ theo batch, chuyển ảnh từ Base64 `LONGBLOB` sang Multipart Object Upload, tách bundle Frontend bằng `React.lazy`.
5. **Khả năng vận hành & Bảo vệ đồ án thuận tiện**: Tương thích hoàn toàn **Node.js 20–26**, có kiểm thử tự động (`node:test`) và triển khai toàn bộ hệ thống (MySQL + Ganache + Smart Contract + Backend + Frontend) chỉ với một lệnh `docker compose up`.

---

## 2. Kiến trúc tổng thể hệ thống (System Architecture)

```mermaid
flowchart TB
    subgraph Client["Trình duyệt người dùng (Browser)"]
        FE["Frontend SPA\n(React 18 + Vite 6 + Redux + Bootstrap 5)"]
    end

    subgraph ReverseProxy["Nginx (Port 5000)"]
        NGX["Static Assets + SPA Fallback\nProxy /api, /uploads, /socket.io"]
    end

    subgraph Backend["Backend Server (Node.js + Express, Port 8063)"]
        API["REST API Layer\n(Helmet, CORS, RateLimit, JWT RBAC)"]
        SIO["Socket.IO Server\n(JWT Auth + Room Isolation)"]
        SVC["Business Services\n(Order, Payment, Inventory, Stats, Recommender)"]
        HOOK["Sequelize Audit Hooks\n(Canonical SHA-256 + Hash Chain)"]
        WORKER["BlockchainSyncWorker\n(Incremental Batch Sync + Mutex)"]
        UPLOAD["Upload Module (Multer)\n/uploads (S3/Cloudinary Ready)"]
    end

    subgraph Data["Tầng Lưu trữ & Mạng ngoài"]
        DB[("MySQL 8.0\n23 bảng chuẩn hóa, FK, Indexes")]
        CHAIN["Ethereum EVM / Ganache\nBlockchainLog.sol (Solidity 0.8.20+)"]
        PAY["Cổng thanh toán\nVNPay (HMAC-SHA512 IPN)\nPayPal REST Orders v2"]
        EXT["Dịch vụ hỗ trợ\nFirebase Admin (Social/OTP)\nSMTP Nodemailer"]
    end

    FE --> NGX
    NGX --> API
    NGX --> SIO
    API --> SVC
    API --> UPLOAD
    SIO --> DB
    SVC --> DB
    SVC --> PAY
    SVC --> EXT
    DB --> HOOK
    HOOK --> DB
    WORKER --> DB
    WORKER --> CHAIN
```

---

## 3. Cấu trúc Monorepo

```text
DATN-Ecommerce-Blockchain/
├── blockchain/                  # Hợp đồng thông minh Solidity, script compile/deploy & test
│   ├── contracts/BlockchainLog.sol
│   ├── scripts/compile.js       # Biên dịch bằng solc (optimizer runs=200) -> artifacts/
│   ├── scripts/deploy.js        # Triển khai bằng ethers v6 (hỗ trợ Ganache & Sepolia)
│   └── test/BlockchainLog.test.js
├── backend/                     # Node.js Express CommonJS thuần (chạy trực tiếp Node 20–26)
│   ├── src/
│   │   ├── app.js & server.js   # Khởi tạo Express, bảo mật HTTP & Socket.IO JWT
│   │   ├── config/              # database.js, blockchain.js, upload.js, firebase.js
│   │   ├── middlewares/         # auth.js (RBAC), errorHandler.js, rateLimiter.js
│   │   ├── models/              # 23 Sequelize Models đồng nhất lowercase
│   │   ├── migrations/ & seeders/
│   │   ├── hooks/               # blockchainLogHook.js
│   │   ├── workers/             # blockchainSyncWorker.js
│   │   ├── services/            # 18 Business Services (Transaction, SQL Aggregations, Recommender)
│   │   ├── controllers/         # 18 Thin Controllers trả đúng HTTP status
│   │   ├── routes/api.js        # Định tuyến API kèm phân quyền đầy đủ
│   │   └── utils/               # jwt, serializer, hash, pricing, vnpay, paypal, errors
│   └── tests/                   # Unit & Integration tests (node:test)
├── frontend/                    # React 18 + Vite 6 + Dart Sass + React Router v6
│   ├── public/resources/        # Tài nguyên ảnh & CSS đã loại bỏ trùng lặp và jQuery
│   └── src/
│       ├── main.jsx & App.jsx   # ErrorBoundary, PersistGate, Lazy Routes, Route Guards
│       ├── axios.js             # Interceptor gắn token an toàn & xử lý 401/lỗi
│       ├── context/             # SocketContext.jsx (1 kết nối chung có xác thực JWT)
│       ├── components/common/   # RouteGuards, ErrorBoundary, MarkdownEditor, ImageLightbox, ModalDialog
│       ├── services/            # Tách theo 9 domain riêng biệt, dùng Axios params
│       ├── store/ & reducer/    # Redux + Redux Persist (immutable)
│       └── container/           # Storefront, User Portal & Admin Dashboard
├── docs/                        # Bộ tài liệu kỹ thuật đầy đủ cho đồ án
└── docker-compose.yml           # Dựng toàn bộ 5 container bằng 1 lệnh
```

---

## 4. Phân tích các luồng nghiệp vụ trọng yếu

### 4.1. Luồng Xác thực & Phân quyền (Authentication & RBAC)

- **4 nhóm vai trò (`Allcode.ROLE`)**:
  - `R1` (**Admin**): Toàn quyền hệ thống (quản lý user/role, cấu hình, thống kê, blockchain).
  - `R4` (**Staff / Saler**): Vận hành cửa hàng (sản phẩm, đơn hàng, voucher, kho, blog, hỗ trợ chat).
  - `R3` (**Shipper**): Xem đơn được phân công, xác nhận giao hàng và tải ảnh bằng chứng giao hàng.
  - `R2` (**Customer**): Mua sắm, quản lý sổ địa chỉ, theo dõi/hủy đơn của chính mình, chat hỗ trợ.
- **Bảo vệ chống chiếm quyền**:
  - JWT ký theo chuẩn RFC 7519 (`expiresIn: '3d'`, tính theo Unix seconds), chứa `sub` (userId) và `roleId`.
  - Middleware `verifyTokenUser` luôn truy vấn lại trạng thái tài khoản (`statusId === 'S1'`) để vô hiệu hóa ngay tài khoản bị khóa.
  - Mọi thao tác trên tài nguyên cá nhân (hồ sơ, đơn hàng, giỏ hàng, địa chỉ, voucher, tin nhắn) bắt buộc đối chiếu sở hữu với **`req.user.id`**.
  - Đăng nhập Google/Facebook và đăng ký OTP gửi **Firebase ID Token** lên Backend để xác thực bằng `firebase-admin` — loại bỏ hoàn toàn mật khẩu cứng phía client.

### 4.2. Luồng Đặt hàng & Thanh toán Server-Authoritative (COD / VNPay / PayPal)

```mermaid
sequenceDiagram
    autonumber
    participant U as Khách hàng (FE)
    participant BE as OrderService (BE)
    participant DB as MySQL (Transaction)
    participant GW as VNPay / PayPal v2

    U->>BE: POST /api/payment-order-vnpay (chỉ gửi addressUserId, typeShipId, voucherId, items[{id, qty}])
    BE->>DB: BEGIN TRANSACTION
    BE->>DB: SELECT productdetailsizes ... FOR UPDATE (khóa tồn kho)
    BE->>BE: Kiểm tra stock >= qty, tính giá từ DB, kiểm tra điều kiện Voucher & phí ship
    BE->>DB: Tạo OrderProduct (statusId='S8', paymentStatus='PENDING', txnRef=UUID) + trừ tồn kho
    BE->>DB: COMMIT
    BE->>BE: Tạo URL ký HMAC-SHA512 (vnp_CreateDate thời gian thực) hoặc gọi PayPal Orders v2
    BE-->>U: Trả về { link, orderId, txnRef }

    U->>GW: Thực hiện thanh toán trên cổng VNPay / PayPal
    GW-->>U: Redirect về /payment/vnpay_return hoặc /payment/success
    GW-->>BE: (VNPay IPN) GET /api/vnpay_ipn

    U->>BE: POST /api/vnpay_return hoặc /api/payment-order-success
    BE->>BE: Xác thực HMAC (timingSafeEqual) + vnp_ResponseCode=='00' + khớp số tiền / Capture PayPal v2
    BE->>DB: BEGIN TRANSACTION (Idempotent check paymentStatus !== 'PAID')
    alt Thanh toán hợp lệ
        BE->>DB: Cập nhật paymentStatus='PAID', statusId='S3', xóa ShopCart, đánh dấu VoucherUsed=1
    else Thanh toán thất bại / hủy
        BE->>DB: Cập nhật paymentStatus='FAILED', statusId='S7', hoàn trả ProductDetailSize.stock
    end
    BE->>DB: COMMIT
    BE-->>U: Kết quả xác nhận đơn hàng chính thức
```

### 4.3. Hệ thống Gợi ý sản phẩm (Cached Collaborative Filtering)
- Thay thế thư viện `js-recommender` cũ (train đồng bộ trên event loop mỗi HTTP request gây treo CPU) bằng [`backend/src/services/recommenderService.js`](../backend/src/services/recommenderService.js) cài đặt **Item-Based Cosine Similarity** thuần JavaScript kèm cơ chế **TTL Cache trong bộ nhớ** (mặc định làm mới mỗi 10 phút hoặc khi cần), trả kết quả trong < 5ms và tự động fallback về sản phẩm phổ biến/mới nhất khi khách hàng chưa có lịch sử đánh giá (xử lý bài toán Cold Start).

### 4.4. Trò chuyện thời gian thực (Authenticated Socket.IO)
- Khi mở kết nối từ [`frontend/src/context/SocketContext.jsx`](../frontend/src/context/SocketContext.jsx), client đính kèm `auth: { token }`.
- Server kiểm tra JWT trong `io.use(...)`, xác nhận quyền truy cập phòng trong sự kiện `joinRoom` (`room.userOne === user.id || room.userTwo === user.id || isAdmin`), lưu tin nhắn với `userId = socket.user.id` và chỉ phát tới `io.to('room:' + roomId)`.
- Toàn bộ ứng dụng Frontend dùng duy nhất **1 kết nối SocketContext** thay vì mở 3 kết nối rời rạc như trước.

---

## 5. Bảng tổng hợp so sánh Trước & Sau cải tiến (Phục vụ bảo vệ đồ án)

| Tiêu chí | Phiên bản cũ (`FE-DATN` + `BE-DATN`) | Phiên bản mới (`DATN-Ecommerce-Blockchain`) |
|---|---|---|
| **Cấu trúc dự án** | 2 repo rời rạc, copy lặp thư mục `resources`, không có Docker | 1 Monorepo thống nhất (`frontend/`, `backend/`, `blockchain/`, `docs/`) + `docker-compose.yml` |
| **Runtime & Build** | `react-scripts 4` + `node-sass 6` + `babel-node` (lỗi trên Node 18+/26) | **Vite 6 + React 18 + Dart Sass** & **Node.js CommonJS thuần** (chạy mượt Node 20–26) |
| **Bảo mật xác thực** | Mass assignment `roleId`, lộ `password` hash & `usertoken`, JWT 56.000 năm, mật khẩu hardcode `'passwordsecrect'` | RBAC chuẩn + kiểm tra sở hữu `req.user.id`, `serializeUser`, JWT 3 ngày chuẩn RFC, Firebase Admin token verification |
| **Bảo mật thanh toán** | Bypass VNPay giá 0đ, thao túng giá từ FE & `localStorage.orderData`, PayPal SDK ngừng hỗ trợ | Tính giá 100% ở BE, DB Transaction khóa kho, VNPay HMAC `timingSafeEqual` + IPN, PayPal REST Orders v2 |
| **Bảo mật FE & Socket** | XSS qua `dangerouslySetInnerHTML`, rò rỉ JWT sang `tygia.com`, jQuery 3.2.1 CVE, chat broadcast toàn hệ thống | `DOMPurify`, gỡ jQuery & 3 bản Bootstrap trùng, sửa Axios interceptor, Socket.IO JWT + room isolation |
| **Tích hợp Blockchain** | `addLog` public, hash không băm dữ liệu, thiếu `previousHash`, sync $O(N \times M)$, ghi rác mỗi lượt xem | `Ownable`/`authorizedWriters`, Canonical JSON Hash Chain, `bytes32` + `addLogBatch`, sync $O(K)$, kiểm chứng 3 lớp trực tiếp |
| **CSDL & Lưu trữ ảnh** | Thiếu FK/Index, không có cột `stock`, lưu ảnh Base64 50MB trong `LONGBLOB`, N+1 nặng | 23 bảng lowercase có FK/Unique/Index, `stock` nguyên tử, upload `multipart/form-data` (`/uploads`), SQL aggregation |
| **Kiểm thử tự động** | Không có test (`echo "Error: no test specified"`) | Unit & Integration test (`node:test`) cho Smart Contract, JWT, Serializer, Hash Chain, VNPay, Pricing, HTTP RBAC |

---

## 6. Tài liệu liên quan

- [Thiết kế Cơ sở dữ liệu & ERD](./DATABASE_DESIGN.md)
- [Đặc tả REST API & Socket.IO](./API_SPECIFICATION.md)
- [Kiến trúc Blockchain & Smart Contract](./BLOCKCHAIN_ARCHITECTURE.md)
- [Hướng dẫn Triển khai & Nhật ký Bảo mật](./DEPLOYMENT_AND_SECURITY.md)
