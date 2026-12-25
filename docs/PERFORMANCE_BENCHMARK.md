# Báo cáo Thực nghiệm & Đánh giá Hiệu năng (Performance & Quality Benchmark)

Tài liệu này trình bày toàn bộ số liệu thực nghiệm đo đạc trực tiếp trên hệ thống **DATN-Ecommerce-Blockchain** (MySQL 8.0 + Node.js 24 + Ganache EVM + k6 v2.4.0), tập trung vào 3 trụ cột định lượng cho buổi bảo vệ đồ án:

1. **So sánh hiệu năng hệ thống khi Tắt và Bật Blockchain Audit (k6 Load Testing)**, bao gồm phân tích và tối ưu hóa lỗi deadlock đồng thời trên InnoDB.
2. **Đánh giá chi phí Gas & thông lượng đồng bộ theo lô (`addLogBatch`) trên Ganache**.
3. **Đánh giá chất lượng thuật toán Gợi ý Sản phẩm Lai (Hybrid Recommender vs Legacy Ratings-Only Baseline)**.

---

## 1. Thực nghiệm Đo tải k6: Bật vs Tắt Blockchain

### 1.1. Thiết lập kịch bản đo đối xứng (Matched Workload)
- **Công cụ**: `k6` chạy kịch bản [`benchmarks/k6/ecommerce-load.js`](../benchmarks/k6/ecommerce-load.js) qua trình điều phối [`benchmarks/run-benchmark.js`](../benchmarks/run-benchmark.js).
- **Cơ sở dữ liệu**: MySQL 8.0 độc lập (`ecom_bench`) đã nạp bộ dữ liệu demo gồm **120 sản phẩm**, **24 khách hàng**, **96 đơn hàng**, **162 đánh giá**, **8 voucher**.
- **Tải đồng thời (15 giây mỗi chế độ)**:
  - **12 Read VUs** gọi liên tục: `GET /api/get-all-product-user?limit=24`, `GET /api/get-detail-product-by-id`, `GET /api/get-product-recommend`.
  - **4 Write VUs** (mỗi VU dùng một tài khoản khách riêng) đặt đơn COD thực sự qua `POST /api/create-new-order` (gồm khóa tồn kho `FOR UPDATE`, tính tiền server-authoritative, tạo `OrderProduct` + `OrderDetail`).
- **Hai chế độ đối chứng**:
  - **Blockchain OFF**: `BLOCKCHAIN_ENABLED=false`, `SKIP_BLOCKCHAIN_AUDIT=true` (không băm SHA-256, không ghi `blockchainlogs`, không đồng bộ Ganache).
  - **Blockchain ON**: `BLOCKCHAIN_ENABLED=true`, `SKIP_BLOCKCHAIN_AUDIT=false` (băm SHA-256 Canonical JSON, nối chuỗi `previousHash`, sau đó đồng bộ toàn bộ bản ghi mới lên Smart Contract `BlockchainLog.sol` trên Ganache bằng `addLogBatch` cỡ lô 50).

### 1.2. Phát hiện lỗi Deadlock dưới tải đồng thời & Kết quả tối ưu
Ở lần đo đầu tiên trước khi tối ưu, `blockchainLogHook.js` thực hiện `SELECT ... FROM blockchainlogs ORDER BY id DESC LIMIT 1 FOR UPDATE` **ngay bên trong transaction đặt hàng**. Dưới tải 4 luồng ghi đồng thời, khóa dòng `ProductDetailSize` kết hợp với InnoDB supremum gap lock ở cuối bảng `blockchainlogs` đã gây lỗi `ER_LOCK_DEADLOCK (errno 1213)`, làm thông lượng tụt xuống **6,91 req/s** và tỷ lệ lỗi đạt **3,00%**.

**Giải pháp kỹ thuật đã áp dụng** ([`backend/src/hooks/blockchainLogHook.js`](../backend/src/hooks/blockchainLogHook.js)):
- Gom các bản ghi audit vào bộ đệm gắn với transaction nghiệp vụ; nếu transaction rollback (vd: voucher không hợp lệ) thì không ghi bất kỳ log rác nào.
- Khi transaction nghiệp vụ vừa commit (giải phóng hoàn toàn khóa tồn kho), `transaction.afterCommit` đẩy toàn bộ lô bản ghi qua hàng đợi tuần tự `auditChainQueue` và thực hiện **1 micro-transaction ngắn (`SELECT` + `bulkCreate`)** riêng trên `blockchainlogs`.
- Kiểm chứng hồi quy bằng bài kiểm thử đồng thời [`backend/tests/audit-concurrency.integration.test.js`](../backend/tests/audit-concurrency.integration.test.js) (8 luồng đặt đơn đồng thời: **0 deadlock, 0 rẽ nhánh chuỗi băm**).

### 1.3. Bảng so sánh kết quả thực nghiệm k6

| Chỉ số đo (12 Read VUs + 4 Write VUs, 15s) | Blockchain OFF | Blockchain ON *(Trước tối ưu)* | **Blockchain ON *(Sau tối ưu)*** | Chênh lệch *(Sau tối ưu vs OFF)* |
|---|---:|---:|---:|---:|
| **Ngưỡng k6 (Thresholds)** | Đạt (`exit 0`) | Không đạt (`exit 99`) | **Đạt (`exit 0`)** | Đạt đầy đủ |
| **Tổng số request (15s)** | 2.478 | 311 | **2.374** | -4,2% |
| **Thông lượng (RPS)** | **163,78 req/s** | 6,91 req/s | **156,53 req/s** | **Giữ 95,6% thông lượng** |
| **Tỷ lệ lỗi / Deadlock** | **0,00%** | 3,00% | **0,00%** | **0% lỗi** |
| **Độ trễ trung bình (Overall Avg)** | 77,72 ms | 126,21 ms | **82,99 ms** | +5,27 ms |
| **Độ trễ trung vị (Overall p50)** | 58,90 ms | 91,76 ms | **60,39 ms** | **+1,49 ms (+2,5%)** |
| **Độ trễ p95 tổng thể** | 232,40 ms | 328,88 ms | **305,06 ms** | +72,66 ms |
| **Catalog Browse p95 (Đọc)** | 113,24 ms | 213,35 ms | **115,02 ms** | **+1,78 ms (~1,6%)** |
| **Product Detail p95 (Đọc)** | 134,94 ms | 198,64 ms | **133,39 ms** | **~0% ảnh hưởng** |
| **Hybrid Recommend p95 (Đọc)** | 70,90 ms | 76,12 ms | **71,70 ms** | **+0,80 ms (~1,1%)** |
| **Đặt hàng COD p50 (Ghi)** | 245,71 ms | 620,47 ms | **380,14 ms** | +134,43 ms |
| **Đặt hàng COD p95 (Ghi)** | 374,82 ms | 817,70 ms | **521,67 ms** | +146,85 ms |

### 1.4. Chi phí Gas & Thông lượng Neo On-Chain (`addLogBatch`)
Trong lượt chạy **Blockchain ON (Sau tối ưu)** ở trên, 139 đơn hàng COD mới phát sinh **417 bản ghi audit** (mỗi đơn gồm cập nhật tồn kho `productdetailsizes`, tạo `orderproducts`, tạo `orderdetails`), sau đó được `BlockchainSyncWorker` neo toàn bộ lên Ganache:

| Chỉ số On-Chain (Ganache EVM) | Giá trị đo thực tế |
|---|---:|
| Tổng bản ghi audit mới sinh | **417 logs** |
| Số bản ghi đồng bộ thành công / lỗi | **417 thành công / 0 lỗi** |
| Số giao dịch batch (`addLogBatch`, max 50 logs/tx) | **9 giao dịch** (giảm **97,8%** số tx so với ghi lẻ từng log) |
| Thời gian đồng bộ toàn bộ 417 bản ghi | **30,52 giây** (**13,66 logs/giây**) |
| Tổng Gas tiêu thụ (tính theo từng giao dịch, không đếm trùng) | **68.739.844 gas** |
| **Gas trung bình / 1 bản ghi audit** | **164.844 gas/log** |

> **Nhận xét kỹ thuật**: Nhờ tách việc neo lên Blockchain sang hàng đợi bất đồng bộ kết hợp gom lô `addLogBatch` và ghi chuỗi băm post-commit, hệ thống giữ được **95,6% thông lượng tổng thể**, **0% lỗi dưới tải đồng thời**, không ảnh hưởng đến trải nghiệm duyệt/tìm kiếm sản phẩm (~1% chênh lệch) trong khi vẫn cung cấp bằng chứng toàn vẹn 3 lớp chống chỉnh sửa dữ liệu.

---

## 2. Đánh giá Chất lượng Thuật toán Gợi ý Sản phẩm (Recommender Evaluation)

### 2.1. Cải tiến thuật toán
- **Baseline (phiên bản cũ)**: Item-based Collaborative Filtering thuần dựa duy nhất vào số sao đánh giá (`comments.star`) với độ tương đồng cosine không hiệu chỉnh; khách mua hàng nhưng chưa viết đánh giá hoàn toàn không được cá nhân hóa.
- **Hybrid Recommender (phiên bản nâng cấp — [`backend/src/services/recommenderService.js`](../backend/src/services/recommenderService.js))**:
  1. Kết hợp **tín hiệu ẩn (lịch sử mua hàng không hủy có suy giảm theo thời gian)** + **tín hiệu tường minh (đánh giá 1–5 sao chuẩn hóa có dấu)**.
  2. Áp dụng **Shrinkage Item-CF**: $\text{sim}'(i, j) = \cos(i, j) \cdot \frac{n_{ij}}{n_{ij} + K}$ ($K=3$) để loại nhiễu từ cặp sản phẩm chỉ trùng 1 người dùng.
  3. Kết hợp **Content Affinity** (danh mục 55%, thương hiệu 30%, phân khúc log-giá 15%) và **Context Product Boost** (`productId` trên trang chi tiết sản phẩm) để giải quyết cold-start.
  4. Kết hợp **Bayesian Popularity Prior** (điểm đánh giá có tiên nghiệm + lượt mua + lượt xem).

### 2.2. Kết quả đo trên tập kiểm thử tách theo thời gian (`npm run eval:recommender`)
Đo trực tiếp trên CSDL demo **120 sản phẩm**, tách 25% tương tác cuối cùng của mỗi khách hàng làm tập kiểm thử ẩn (23 người dùng đủ điều kiện đánh giá):

| Chỉ số xếp hạng | Baseline @5 | **Hybrid @5** | Cải thiện @5 | Baseline @10 | **Hybrid @10** | Cải thiện @10 |
|---|---:|---:|---:|---:|---:|---:|
| **Precision@K** | 0,1217 | **0,2000** | **+64,3%** | 0,0696 | **0,1348** | **+93,7%** |
| **Recall@K** | 0,2065 | **0,3659** | **+77,2%** | 0,2500 | **0,4746** | **+89,8%** |
| **NDCG@K** | 0,2107 | **0,3384** | **+60,6%** | 0,2276 | **0,3885** | **+70,7%** |
| **HitRate@K** | 34,78% | **56,52%** | **+21,74 đ%** | 43,48% | **73,91%** | **+30,43 đ%** |
| **MRR@K** | 0,2717 | **0,4094** | **+50,7%** | 0,2828 | **0,4331** | **+53,1%** |
| **Catalog Coverage** | 38,33% | **53,33%** | **+15,00 đ%** | 50,00% | **71,67%** | **+21,67 đ%** |

---

## 3. Minh chứng Phát hiện Chỉnh sửa Dữ liệu (Tamper Evidence)

Chạy kiểm chứng thực tế bằng `npm run demo:tamper` và `npm run test:blockchain-e2e` (Chrome thật + MySQL + Ganache):

1. **Trước khi chỉnh sửa**: Đơn hàng `#4` (`totalPrice = 930.000đ`) đồng bộ lên Ganache (khối `#11`) → Kiểm tra 3 lớp trả về **`VERIFIED`** (`dbHashMatch: true`, `chainLinkValid: true`, `onChainVerified: true`).
2. **Giả lập chỉnh sửa trực tiếp trong MySQL** (`UPDATE blockchainlogs SET dataSnapshot = ...` đổi `totalPrice` thành `0`):
   - `storedHash`: `0x92e4583ad4fc7b3a0dad3f2b5e8ab42c11e43b03cb4fc2b4ee5b7cfe806a96f2`
   - `recomputedHash`: `0xaaa1a7401ac953d4358734000056c0882088050780c2b24f969ed7064e24b546`
   - Kết quả: **`MISMATCH`** (`dbHashMatch: false`, `onChainVerified: false`), giao diện Admin cảnh báo đỏ **"Phát hiện dữ liệu không khớp."** + **"Không khớp On-Chain"**.
3. **Sau khi khôi phục dữ liệu gốc**: Trả về **`VERIFIED`** trên cả 3 lớp.

---

## 4. Lệnh tái hiện toàn bộ thực nghiệm

```bash
# 1. Đánh giá thuật toán gợi ý trên CSDL hiện tại
cd backend && npm run eval:recommender

# 2. Chạy kịch bản demo phát hiện chỉnh sửa dữ liệu với Ganache
cd backend && npm run demo:tamper

# 3. Chạy kiểm thử E2E trình duyệt Chrome -> MySQL -> Ganache -> Tamper UI
cd frontend && NODE_ENV=test RUN_CHAIN_INTEGRATION=1 TEST_RPC_URL=http://127.0.0.1:8545 npm run test:blockchain-e2e

# 4. Chạy benchmark tải k6 so sánh Blockchain OFF vs ON
K6_BIN=k6 TEST_RPC_URL=http://127.0.0.1:8545 node benchmarks/run-benchmark.js
```
