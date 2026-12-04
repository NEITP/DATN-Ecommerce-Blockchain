# Hướng dẫn Triển khai & Nhật ký Khắc phục Bảo mật (Deployment & Security)

Tài liệu này mô tả quy trình triển khai hệ thống bằng **Docker Compose** hoặc chạy phát triển cục bộ trên **Node.js 20–26**, quản lý biến môi trường an toàn và danh mục chi tiết toàn bộ các lỗ hổng bảo mật đã được kiểm toán và khắc phục từ hai kho mã nguồn gốc (`FE-DATN`, `BE-DATN`).

---

## 1. Nhật ký khắc phục lỗ hổng bảo mật (Security Remediation Log)

### 1.1. Mức độ Nghiêm trọng (Critical — P0)

| Mã | Lỗ hổng ở phiên bản cũ | Cách khắc phục trong phiên bản mới |
|---|---|---|
| SEC-01 | **Mass Assignment tạo tài khoản Admin** (`POST /api/create-new-user` nhận thẳng `roleId` từ body) | Bỏ qua `roleId` từ người dùng ẩn danh, luôn ép mặc định `roleId = 'R2'`. Chỉ Admin `R1` đã xác thực mới được chỉ định vai trò khác |
| SEC-02 | **Leo thang đặc quyền & IDOR toàn diện** (`PUT /api/update-user` cho đổi `roleId` của user bất kỳ; mọi API tin vào `userId` client gửi lên thay vì `req.user.id`) | Tất cả API bảo vệ đọc danh tính từ **`req.user.id`** (từ JWT đã xác thực). Khách hàng không thể xem/sửa đơn, giỏ hàng, địa chỉ, tin nhắn hay vai trò của người khác |
| SEC-03 | **Rò rỉ `password` hash & `usertoken` công khai** (lỗi dây chuyền chiếm tài khoản Admin qua `get-detail-user-by-id` + `forgotpassword-email`) | Khóa xác thực toàn bộ API nhạy cảm; chuẩn hóa **`serializeUser()`** loại bỏ tuyệt đối `password`, `usertoken`, `verifyEmailToken`, `resetPasswordToken` trên mọi truy vấn; tách token xác thực email và token đặt lại mật khẩu kèm TTL 15 phút |
| SEC-04 | **Bypass thanh toán VNPay & thao túng giá từ client** (`payment-order-vnpay-success` không kiểm tra chữ ký/mã lỗi; FE gửi `total`/`realPrice`/`localStorage.orderData`) | Kiến trúc **Server-Authoritative**: BE tự tra giá sản phẩm/phí ship/voucher từ DB, tạo đơn `PENDING` trong Transaction, ký VNPay theo thời gian thực (`Asia/Ho_Chi_Minh`), xác thực bằng **VNPay IPN / Return HMAC-SHA512 (`crypto.timingSafeEqual`) + `vnp_ResponseCode === '00'` + khớp `vnp_Amount`**, và capture PayPal qua **PayPal REST Orders v2** phía server |
| SEC-05 | **Social Login dùng mật khẩu tĩnh hardcode `'passwordsecrect'` & OTP chỉ kiểm tra ở client** | Xóa hoàn toàn mật khẩu cứng; FE lấy Firebase ID Token (`user.getIdToken()`) gửi lên `/api/auth/social-login` và `/api/auth/register-phone` để BE xác thực bằng `firebase-admin` SDK |
| SEC-06 | **JWT sống ~56.000 năm** (`exp` truyền milliseconds thay vì Unix seconds) & **dùng chung 1 bcrypt salt tĩnh** | Sửa `jwt.sign(..., { expiresIn: '3d' })` đúng chuẩn RFC 7519; băm mật khẩu bằng `await bcrypt.hash(password, 10)` tạo salt ngẫu nhiên riêng cho từng user |
| SEC-07 | **Tắt xác thực chứng chỉ TLS toàn tiến trình** (`NODE_TLS_REJECT_UNAUTHORIZED = 0`) | Gỡ bỏ hoàn toàn; toàn bộ kết nối HTTPS (PayPal, VNPay, SMTP, RPC) xác thực chứng chỉ chuẩn |
| SEC-08 | **Commit `.env` và hardcode secret lên Git** (PayPal keys, VNPay secret, Infura key, JWT secret, Firebase config) | Xóa toàn bộ secret khỏi mã nguồn, thêm `.env` vào `.gitignore`, cung cấp `.env.example` chuẩn; chuyển toàn bộ khóa bí mật sang biến môi trường |
| SEC-09 | **Socket.IO không xác thực & phát tin nhắn toàn hệ thống** (`io.emit` gửi mọi tin chat cho mọi client; sự kiện `syncBlockchain` công khai) | Bắt buộc xác thực JWT trong `io.use(...)`; kiểm tra quyền thành viên phòng trước khi `socket.join('room:' + roomId)` và chỉ phát tin trong đúng phòng; loại bỏ sự kiện socket đồng bộ blockchain không xác thực |
| SEC-10 | **Stored XSS & rò rỉ JWT sang bên thứ 3 (`tygia.com`)** | Lọc toàn bộ HTML qua **`DOMPurify.sanitize()`** trước khi render; sửa `axios.js` và loại bỏ việc gắn `Authorization` lên domain bên thứ 3 |
| SEC-11 | **Smart Contract `addLog()` mở `public` không có phân quyền** | Bổ sung `onlyOwner` / `onlyAuthorized` (`authorizedWriters`) và băm dữ liệu thực (Canonical JSON Snapshot + `previousHash`) |

### 1.2. Mức độ Cao & Trung bình (High / Medium — P1–P3)
- **Tăng cường lớp HTTP**: Bật `helmet`, cấu hình `cors` theo allowlist (`CORS_ORIGINS`), `express-rate-limit` chống brute-force trên các endpoint đăng nhập/đăng ký/quên mật khẩu, hạ giới hạn JSON body từ `50mb` xuống `2mb`.
- **Upload ảnh an toàn**: Thay ảnh Base64 30–50MB bằng `multer` `multipart/form-data` (`POST /api/upload`), kiểm tra whitelist MIME (`image/jpeg`, `image/png`, `image/webp`, `image/gif`), giới hạn `5MB`, đặt tên file bằng UUID ngẫu nhiên (chống path traversal).
- **Loại bỏ thư viện có lỗ hổng CVE**: Gỡ `jQuery 3.2.1` (CVE XSS), `xlsx 0.18.5` (Prototype Pollution/ReDoS), `axios 0.21.1`, `node-sass 6.0.0`, `react-scripts 4.0.3`, `paypal-rest-sdk`, `mysql2 2.2.5`, `sequelize 6.6.2`, `jsonwebtoken 8.5.1`, `ejs 3.1.5`.

---

## 2. Triển khai nhanh bằng Docker Compose (Khuyến nghị)

### Yêu cầu môi trường
- Docker Desktop / Docker Engine + Docker Compose v2

### Các bước thực hiện
1. **Tạo file cấu hình `.env`** từ mẫu ở thư mục gốc:
   ```bash
   cp .env.example .env
   ```
   Cập nhật tối thiểu `JWT_SECRET`, `DB_PASSWORD`, `MYSQL_ROOT_PASSWORD` (và khóa sandbox VNPay/PayPal nếu cần test thanh toán online).

2. **Khởi động toàn bộ hệ thống (MySQL + Ganache + Deploy Smart Contract + Backend + Frontend)**:
   ```bash
   docker compose up --build -d
   ```
   - `datn-mysql`: MySQL 8.0 (`3306`) với healthcheck tự động
   - `datn-ganache`: Mạng Ethereum cục bộ (`7545`, `chainId = 1337`)
   - `datn-contract-deployer`: Tự động biên dịch & deploy `BlockchainLog.sol`, ghi địa chỉ vào `blockchain/artifacts/deployment.json`
   - `datn-backend`: API Server (`8063`) tự đọc `deployment.json` được mount read-only
   - `datn-frontend`: Nginx phục vụ bản build Vite (`5000`) và reverse proxy `/api`, `/uploads`, `/socket.io` tới Backend

3. **Chạy Migration và Seed dữ liệu mẫu lần đầu**:
   ```bash
   docker compose exec backend npm run migrate
   docker compose exec backend npm run seed
   ```

4. **Kiểm tra trạng thái hệ thống**:
   - Giao diện người dùng: `http://localhost:5000`
   - Trang quản trị: `http://localhost:5000/admin` (đăng nhập bằng `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`)
   - Healthcheck API: `GET http://localhost:8063/api/health`

---

## 3. Chạy phát triển cục bộ (Local Development — Node.js 20–26)

### Bước 1: Blockchain (`blockchain/`)
```bash
cd blockchain
npm install
npm run compile
npm test
# Khởi chạy Ganache cục bộ ở cổng 7545, sau đó:
npm run deploy
```

### Bước 2: Backend (`backend/`)
```bash
cd backend
cp .env.example .env    # Điền thông tin MySQL, JWT_SECRET, RPC URL
npm install
npm run migrate
npm run seed
npm test                # Chạy bộ unit/integration test bảo mật & nghiệp vụ
npm run dev             # Chạy ở http://localhost:8063 (Node --watch, không cần babel-node)
```

### Bước 3: Frontend (`frontend/`)
```bash
cd frontend
cp .env.example .env    # Mặc định VITE_BACKEND_URL=http://localhost:8063
npm install
npm run dev             # Chạy Vite Dev Server ở http://localhost:5000
npm run build           # Kiểm thử đóng gói production -> frontend/dist/
```

---

## 4. Lưu ý khi triển khai Production thực tế

1. **Quản lý khóa bí mật**:
   - Không lưu `JWT_SECRET`, `BLOCKCHAIN_PRIVATE_KEY`, khóa VNPay/PayPal trong file tĩnh trên server; sử dụng Secret Manager (AWS Secrets Manager, Vault, GitHub Actions Secrets).
   - Luôn sinh `JWT_SECRET` tối thiểu 64 byte ngẫu nhiên.
2. **HTTPS & Reverse Proxy**:
   - Đặt Nginx/Cloudflare/ALB phía trước với chứng chỉ TLS (Let's Encrypt/ACM) và đặt `CORS_ORIGINS` đúng tên miền production.
   - Cấu hình `VNP_RETURNURL` & URL IPN `https://<domain>/api/vnpay_ipn` trên cổng quản trị VNPay Merchant.
3. **Lưu trữ tệp tin (Object Storage)**:
   - Mô-đun `backend/src/config/upload.js` được tách riêng khỏi service; khi scale nhiều instance backend, chỉ cần thay adapter lưu đĩa cục bộ bằng AWS S3 / Cloudflare R2 / Cloudinary mà không phải sửa các API nghiệp vụ.
4. **Mạng Blockchain Production**:
   - Khi chuyển từ Ganache sang Testnet (Sepolia/Polygon Amoy) hoặc mạng Consortium riêng (Hyperledger Besu/Polygon Edge): cấu hình `BLOCKCHAIN_RPC_URL`, `BLOCKCHAIN_CONTRACT_ADDRESS`, cấp quyền ví backend qua `setWriter(backendWallet, true)` và lưu private key trong KMS.
