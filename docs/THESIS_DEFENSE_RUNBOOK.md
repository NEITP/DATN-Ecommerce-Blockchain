# Tài liệu Triển khai & Kịch bản Bảo vệ Đồ án Tốt nghiệp

Tài liệu này cung cấp hướng dẫn chuẩn bị môi trường demo và kịch bản trình diễn trực tiếp trước Hội đồng Bảo vệ (10–15 phút), đảm bảo mọi tính năng nổi bật (Thương mại điện tử, Gợi ý sản phẩm lai, Blockchain Audit 3 lớp, Phát hiện sửa dữ liệu trái phép, Tự phục hồi RPC và Đánh giá hiệu năng k6) đều vận hành trơn tru và có số liệu đối chứng.

---

## 1. Chuẩn bị môi trường Demo (Checklist trước giờ bảo vệ)

### Phương án A — Docker Compose (1 lệnh trọn bộ)
```bash
cp .env.example .env
# Kiểm tra các biến tối thiểu trong .env:
# JWT_SECRET (>= 64 ký tự hex), DB_PASSWORD, MYSQL_ROOT_PASSWORD, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD

docker compose up --build -d
docker compose exec backend npm run migrate
docker compose exec backend npm run seed
docker compose exec backend npm run seed:demo
```
> **Tái sử dụng Smart Contract khi khởi động lại Docker**: `blockchain/scripts/deploy.js` kiểm tra `blockchain/artifacts/deployment.json` và xác nhận bytecode vẫn tồn tại trên Ganache trước khi deploy mới. Khi restart container (`docker compose restart`), địa chỉ hợp đồng và toàn bộ lịch sử log on-chain được giữ nguyên.

### Phương án B — Chạy cục bộ (Node.js 20–24 + MySQL 8 + Ganache cổng 8545)
```bash
# 1. Khởi chạy Ganache trên cổng 8545 (khớp với Docker & .env.example)
npx ganache --port 8545 --chain.chainId 1337

# 2. Biên dịch & triển khai Smart Contract
cd blockchain && npm ci && npm run compile && npm run deploy

# 3. Khởi tạo CSDL & nạp 120 sản phẩm, 96 đơn hàng, 162 đánh giá, 8 voucher demo
cd ../backend && npm ci && npm run migrate && npm run seed && npm run seed:demo
npm run dev   # http://localhost:8063 (Swagger UI tại http://localhost:8063/api/docs)

# 4. Khởi chạy Frontend Vite
cd ../frontend && npm ci && npm run dev   # http://localhost:5000
```

### Tài khoản Demo có sẵn sau khi chạy `seed:demo`
| Vai trò | Email | Mật khẩu | Mục đích demo |
|---|---|---|---|
| **Admin (`R1`)** | Giá trị `SEED_ADMIN_EMAIL` | Giá trị `SEED_ADMIN_PASSWORD` | Dashboard quản trị, Blockchain Audit, kiểm tra 3 lớp |
| **Khách hàng (`R2`)** | `demo.customer.01@eiser.local` .. `24` | `DemoCustomer#2026` | Mua hàng, lọc nâng cao, Wishlist, Hành trình đơn hàng |
| **Shipper (`R3`)** | `demo.shipper@eiser.local` | `DemoCustomer#2026` | Nhận giao đơn & xác nhận đã giao (`S5 → S6`) |

---

## 2. Kịch bản Trình diễn Bảo vệ (12 phút)

### Phần 1 — Trải nghiệm Thương mại Điện tử & Gợi ý Sản phẩm (3 phút)
1. Mở trang chủ `http://localhost:5000` (trình diễn responsive desktop & mobile 375px).
2. Gõ tìm kiếm không dấu trên thanh **Tìm kiếm tức thời** (ví dụ: `giay nike`, `ao linen`) → danh sách gợi ý xuất hiện ngay lập tức.
3. Vào `/shop` với **120 sản phẩm demo**: kết hợp bộ lọc danh mục + thương hiệu + kích cỡ + khoảng giá + còn hàng → giữ nguyên trạng thái lọc khi quay lại bằng nút Back trình duyệt.
4. Đăng nhập `demo.customer.01@eiser.local`, nhấn tim lưu vào **Wishlist** (`/wishlist`), xem chi tiết sản phẩm → kiểm tra mục **Đã xem gần đây** (`/recently-viewed`) và danh sách **Có thể bạn thích** (Hybrid Recommender).
5. Mở `/user/order/<id>`: trình diễn **Hành trình đơn hàng trực quan** với các mốc thời gian thực (`Đặt hàng → Đã xác nhận → Đang giao → Đã giao`), đồng thời nhấn mạnh khách hàng chỉ thấy trạng thái giao hàng đã lọc sạch, **không bị rò rỉ dữ liệu kiểm toán nội bộ**.

### Phần 2 — Luồng Đặt hàng ACID & Blockchain Audit Realtime (3 phút)
1. Thêm 1 sản phẩm vào giỏ hàng, chọn phí vận chuyển và áp mã voucher `EISER10` → bấm **Đặt hàng (COD)**.
2. Mở tab quản trị `http://localhost:5000/admin/BlockchainLogDB` bằng tài khoản Admin:
   - Chỉ vào **Dashboard Blockchain Realtime**: hiển thị trạng thái kết nối mạng (`Chain 1337`, số khối hiện tại), số bản ghi `Đã ghi / Đang chờ / Lỗi`, tốc độ ghi 60 giây, độ trễ đồng bộ trung bình và **tổng Gas + phí ETH tính theo từng giao dịch (không đếm trùng khi ghi theo lô)**.
   - Bấm **"Đồng bộ ngay"** (hoặc chờ worker tự động đồng bộ).
   - Nhập mã đơn vừa tạo vào ô **"Tra cứu theo mã đơn"** → bấm **"Xem lịch sử"** → bấm **"Kiểm tra #..."**.
   - Cửa sổ xác minh hiển thị **3/3 lớp khớp (`VERIFIED`)**:
     1. Nội dung bản ghi khớp SHA-256 Canonical JSON
     2. Liên kết `previousHash` chuỗi băm hợp lệ
     3. Đã xác thực bất biến On-Chain trên Smart Contract (`txHash`, `blockNumber`).

### Phần 3 — Demo Trực tiếp Phát hiện Chỉnh sửa Dữ liệu Trái phép (3 phút — Điểm nhấn)
Có thể thực hiện theo 2 cách (nên chạy CLI nhanh hoặc trực tiếp trong MySQL + UI):

**Cách 1 — Chạy kịch bản tự động có hoàn tác an toàn (`npm run demo:tamper`):**
```bash
cd backend
npm run demo:tamper
```
Kết quả JSON in ra minh chứng rõ ràng 3 bước:
- `beforeTamper`: `verdict: "VERIFIED"`, `dbHashMatch: true`, `onChainVerified: true`
- `afterTamper` (sửa `totalPrice` trực tiếp trong MySQL thành `0`): `verdict: "MISMATCH"`, `dbHashMatch: false`, `onChainVerified: false` cùng hai chuỗi `storedHash` và `recomputedHash` khác nhau hoàn toàn.
- `afterRestore`: khôi phục dữ liệu gốc → `VERIFIED` trở lại.

**Cách 2 — Trình diễn trực tiếp trên Giao diện Admin:**
1. Sửa trực tiếp `dataSnapshot` của bản ghi đơn demo trong MySQL (đổi `totalPrice` → `0`).
2. Quay lại trang Admin `/admin/BlockchainLogDB`, bấm lại **"Kiểm tra"** trên đúng bản ghi đó.
3. Giao diện lập tức báo đỏ **"Phát hiện dữ liệu không khớp."**, mục **Nội dung bản ghi: Sai lệch**, mục **Khớp Smart Contract: Không khớp On-Chain**.
4. Khôi phục lại bản ghi gốc sau khi hội đồng quan sát xong.

### Phần 4 — Minh chứng Kỹ thuật, OpenAPI & Benchmark Hiệu năng (3 phút)
1. Mở `http://localhost:8063/api/docs`: trình diễn bộ đặc tả **OpenAPI 3.0.3 / Swagger Explorer** (139 endpoints đầy đủ, hỗ trợ tìm kiếm và gửi thử request kèm Bearer JWT).
2. Trình bày số liệu thực nghiệm trong [`docs/PERFORMANCE_BENCHMARK.md`](./PERFORMANCE_BENCHMARK.md):
   - **Hiệu năng hệ thống (k6 — Bật vs Tắt Blockchain)**: nhờ cơ chế **ghi bất đồng bộ + gom lô `addLogBatch`**, độ trễ đặt hàng không bị chặn bởi thời gian đào block, tải đọc không bị ảnh hưởng và chi phí gas mỗi log giảm mạnh.
   - **Chất lượng thuật toán gợi ý (`npm run eval:recommender`)**: Hybrid Recommender vượt trội rõ rệt so với bản Baseline cũ (chỉ dùng sao đánh giá) trên cả Precision@K, Recall@K, NDCG@K, HitRate@K và Catalog Coverage.
3. Minh chứng kiểm thử tự động CI/CD: 2 workflow GitHub Actions (`CI` và `MySQL integration`) chạy đầy đủ unit test, MySQL integration test, kiểm thử hợp đồng Ganache và Chrome E2E.

---

## 3. Các Câu hỏi Hội đồng Thường gặp & Điểm trả lời chính

1. **Tại sao không ghi thẳng dữ liệu đơn hàng lên Blockchain ngay trong request đặt hàng?**
   - Ghi đồng bộ sẽ làm request đặt hàng phải chờ block confirmation (tăng độ trễ, dễ timeout và làm sập luồng bán hàng khi RPC gián đoạn). Thay vào đó, hệ thống băm SHA-256 Canonical JSON + nối chuỗi `previousHash` ngay trong cùng DB Transaction (chi phí chỉ vài ms), sau đó `BlockchainSyncWorker` gom lô lên đến 50 bản ghi/giao dịch (`addLogBatch`) để vừa giữ UX nhanh vừa giảm đáng kể chi phí gas, và tự động đồng bộ bù khi RPC kết nối lại.
2. **Nếu kẻ tấn công sửa cả `dataSnapshot` lẫn `hash` trong MySQL thì sao?**
   - Lớp 2 (liên kết `previousHash` của bản ghi kế tiếp) bị gãy ngay lập tức, đồng thời Lớp 3 đối chiếu `verifyHash(onChainLogId, recomputedHash)` với Smart Contract bất biến trên Blockchain sẽ trả về `false` (`MISMATCH`).
3. **Nếu Blockchain đang mất kết nối thì hệ thống có báo nhầm "đã xác minh" không?**
   - Không. Hệ thống phân biệt rõ 3 trạng thái: `VERIFIED` (đủ 3/3 lớp kể cả on-chain), `UNCONFIRMED` (khớp cục bộ nhưng chưa xác nhận được on-chain — trả `verified: false`), và `MISMATCH` (phát hiện sai lệch dữ liệu).
4. **Đơn thanh toán online (VNPay/PayPal) bị khách bỏ dở giữa chừng thì tồn kho xử lý thế nào?**
   - Hệ thống giữ hàng tối đa 30 phút. Worker định kỳ mỗi phút sẽ khóa từng đơn hết hạn bằng `SELECT ... FOR UPDATE`, chuyển sang `S7/FAILED`, hoàn tồn kho và hoàn voucher vào ví khách đúng 1 lần; nếu callback cổng thanh toán đến muộn sau khi đã hủy thì hệ thống từ chối mở lại đơn và ghi cảnh báo đối soát.
5. **Khách hàng có sửa được giá hoặc dùng lại giỏ hàng cũ khi đặt đơn không?**
   - Không. Mọi đơn giá, phí vận chuyển và điều kiện voucher đều được Backend tính lại 100% từ MySQL trong Transaction có khóa dòng; giỏ hàng thay đổi ở tab khác bị phát hiện ngay (HTTP 409) trước khi trừ kho.
