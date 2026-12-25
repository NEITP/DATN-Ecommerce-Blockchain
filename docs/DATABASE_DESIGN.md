# Thiết kế Cơ sở dữ liệu (Database Design)

Tài liệu này mô tả kiến trúc cơ sở dữ liệu MySQL 8.0 của hệ thống **DATN E-Commerce + Blockchain Audit Log**, toàn bộ 23 bảng dữ liệu, sơ đồ quan hệ thực thể (ERD), chiến lược đánh chỉ mục (Indexing), ràng buộc toàn vẹn (Foreign Keys / Unique Constraints) và các cải tiến trọng yếu so với phiên bản đồ án gốc.

---

## 1. Tổng quan chuẩn hóa so với phiên bản cũ

| Hạng mục | Phiên bản cũ (`BE-DATN`) | Phiên bản mới (`DATN-Ecommerce-Blockchain`) |
|---|---|---|
| Quy ước tên bảng | Lẫn lộn chữ hoa/thường (`Orderproducts`, `Shopcarts`, `Productimages` vs model PascalCase) — lỗi ngay trên Linux MySQL | **100% lowercase đồng nhất** (`orderproducts`, `shopcarts`, `productimages`, ...) xuyên suốt Model & Migration |
| Khóa ngoại (Foreign Key) | Không khai báo ràng buộc khóa ngoại ở tầng DB | Khai báo đầy đủ **Foreign Key** kèm chính sách `ON UPDATE CASCADE` và `ON DELETE CASCADE / RESTRICT / SET NULL` phù hợp nghiệp vụ |
| Ràng buộc duy nhất (`UNIQUE`) | Không có — cho phép trùng email, trùng mã voucher, 1 user lưu trùng 1 voucher | Bổ sung `UNIQUE` cho `allcodes.code`, `users.email`, `vouchers.codeVoucher`, `voucheruseds(voucherId, userId)`, `orderproducts.txnRef`, `blockchainlogs.hash` |
| Quản lý tồn kho | **Lỗi hỏng hoàn toàn**: không có cột `stock` ở `ProductDetailSize` nhưng `orderService` vẫn trừ `stock` gây `NaN` | Bổ sung cột `productdetailsizes.stock` (`INTEGER NOT NULL DEFAULT 0`), đồng bộ nguyên tử (atomic) trong `sequelize.transaction()` + `SELECT ... FOR UPDATE` |
| Lưu trữ hình ảnh | Lưu Base64 trong `LONGBLOB` ở 6 bảng (tới 30–50MB/bản ghi), gây phình DB & nghẽn RAM | Lưu đường dẫn URL (`/uploads/<uuid>.<ext>` hoặc CDN/S3 URL) trong cột `TEXT`; vẫn tương thích ngược khi đọc bản ghi cũ |
| Lưu vết thanh toán online | Không lưu `totalPrice`, `paymentMethod`, `paymentStatus`, `txnRef`, `paypalOrderId` — dễ bypass thanh toán | Bổ sung đầy đủ các cột đối soát thanh toán server-authoritative và chống xử lý trùng (idempotency) qua `txnRef` (`UNIQUE`) |
| Token xác thực & khôi phục | Dùng chung 1 cột `usertoken` không có hạn dùng cho cả xác thực email lẫn quên mật khẩu | Tách riêng `verifyEmailToken` + `verifyEmailExpiresAt` và `resetPasswordToken` + `resetPasswordExpiresAt` (TTL 15 phút) |
| Bảng `blockchainlogs` | Chỉ có 5 cột cơ bản, thiếu `previousHash` (bị bỏ qua khi ghi), thiếu `dataSnapshot`, `txHash`, `syncStatus` | Bổ sung đầy đủ `dataSnapshot`, `hash`, `previousHash`, `txHash`, `blockHash`, `blockNumber`, `onChainLogId`, `senderAddress`, `syncStatus`, `errorMessage` |

---

## 2. Sơ đồ quan hệ thực thể (ERD)

```mermaid
erDiagram
    allcodes ||--o{ users : "roleId / genderId"
    allcodes ||--o{ products : "categoryId / brandId / statusId"
    allcodes ||--o{ productdetailsizes : "sizeId"
    allcodes ||--o{ orderproducts : "statusId"
    allcodes ||--o{ blogs : "subjectId"
    allcodes ||--o{ typevouchers : "typeVoucher"

    users ||--o{ addressusers : "owns"
    users ||--o{ shopcarts : "adds"
    users ||--o{ voucheruseds : "claims"
    users ||--o{ comments : "writes"
    users ||--o{ blogs : "authors"
    users ||--o{ receipts : "creates"
    users ||--o{ orderproducts : "ships (shipperId)"
    users ||--o{ roommessages : "userOne / userTwo"
    users ||--o{ messages : "sends"

    products ||--o{ productdetails : "has variants"
    products ||--o{ comments : "reviewed by"
    productdetails ||--o{ productdetailsizes : "has sizes/stock"
    productdetails ||--o{ productimages : "has images"

    productdetailsizes ||--o{ shopcarts : "in cart"
    productdetailsizes ||--o{ orderdetails : "ordered"
    productdetailsizes ||--o{ receiptdetails : "imported"

    addressusers ||--o{ orderproducts : "delivers to"
    typeships ||--o{ orderproducts : "shipping method"
    typevouchers ||--o{ vouchers : "defines rule"
    vouchers ||--o{ voucheruseds : "claimed by"
    vouchers ||--o{ orderproducts : "applied to"
    orderproducts ||--o{ orderdetails : "contains"

    suppliers ||--o{ receipts : "supplies"
    receipts ||--o{ receiptdetails : "details"

    blogs ||--o{ comments : "commented by"
    roommessages ||--o{ messages : "contains"
```

---

## 3. Chi tiết các nhóm bảng (23 bảng)

### 3.1. Nhóm Danh mục & Người dùng
1. **`allcodes`**: Bảng từ điển dùng chung (`type`, `code` UNIQUE, `value`) quản lý:
   - `ROLE`: `R1` (Admin), `R2` (Khách hàng), `R3` (Shipper), `R4` (Nhân viên bán hàng/Saler)
   - `STATUS` / `STATUS-ORDER`: `S1` (Hoạt động), `S2` (Vô hiệu), `S3` (Chờ xác nhận), `S4` (Đã xác nhận/Đóng gói), `S5` (Đang giao), `S6` (Đã giao thành công), `S7` (Đã hủy), `S8` (Hoàn trả)
   - `GENDER`, `CATEGORY`, `BRAND`, `SIZE`, `SUBJECT`, `TYPEVOUCHER`
2. **`users`**: Tài khoản người dùng (`email` UNIQUE, `password` bcrypt per-user salt, `roleId` mặc định `'R2'`, `statusId` mặc định `'S1'`, `isActiveEmail`, `verifyEmailToken`/`ExpiresAt`, `resetPasswordToken`/`ExpiresAt`, `image` URL).
3. **`addressusers`**: Sổ địa chỉ giao hàng gắn chặt `userId -> users.id` (`ON DELETE CASCADE`).

### 3.2. Nhóm Sản phẩm & Kho hàng
4. **`products`**: Thông tin sản phẩm gốc (`name`, `contentHTML`, `contentMarkdown`, `statusId`, `categoryId`, `brandId`, `view`, `madeby`, `material`).
5. **`productdetails`**: Biến thể màu sắc/phiên bản (`productId -> products.id`, `nameDetail`, `originalPrice`, `discountPrice`, `description`).
6. **`productdetailsizes`**: Biến thể kích thước & **tồn kho thực** (`productdetailId -> productdetails.id`, `sizeId`, `width`, `height`, `weight`, **`stock` NOT NULL DEFAULT 0**).
7. **`productimages`**: Danh sách ảnh của từng `productdetailId` (`caption`, `image` URL).
8. **`suppliers`**: Nhà cung cấp (`name`, `address`, `phonenumber`, `email`).
9. **`receipts`**: Phiếu nhập kho (`userId -> users.id`, `supplierId -> suppliers.id`).
10. **`receiptdetails`**: Chi tiết phiếu nhập (`receiptId -> receipts.id ON DELETE CASCADE`, `productDetailSizeId -> productdetailsizes.id`, `quantity`, `price`). Khi thêm phiếu nhập, hệ thống tự động cộng `quantity` vào `productdetailsizes.stock` trong cùng Transaction.

### 3.3. Nhóm Giỏ hàng, Khuyến mãi & Đơn hàng
11. **`shopcarts`**: Giỏ hàng của từng user (`userId`, `productdetailsizeId`, `quantity`, `statusId`).
12. **`typeships`**: Phương thức giao hàng và phí vận chuyển (`type`, `price`).
13. **`typevouchers`**: Quy tắc giảm giá (`typeVoucher`: `percent` / `cash`, `value`, `maxValue`, `minValue`).
14. **`vouchers`**: Mã giảm giá (`codeVoucher` UNIQUE, `typeVoucherId`, `fromDate`, `toDate`, `amount`).
15. **`voucheruseds`**: Trạng thái ví voucher của từng khách (`UNIQUE(voucherId, userId)`, `status`: `0` chưa dùng, `1` đã dùng).
16. **`orderproducts`**: Bảng đơn hàng chuẩn hóa Server-Authoritative:
    - Thông tin giao hàng: `addressUserId`, `typeShipId`, `shipperId`, `note`, `image` (ảnh bằng chứng giao hàng).
    - Thông tin tài chính do Server tính: `totalPrice`, `shippingFee`, `discountAmount`, `voucherId`.
    - Trạng thái thanh toán & đối soát: `isPaymentOnline`, `paymentMethod` (`COD`/`PAYPAL`/`VNPAY`), `paymentStatus` (`UNPAID`/`PENDING`/`PAID`/`FAILED`/`REFUNDED`), `txnRef` (`UNIQUE`), `paypalOrderId`.
17. **`orderdetails`**: Chi tiết sản phẩm trong đơn (`orderId`, `productId -> productdetailsizes.id`, `quantity`, `realPrice` lấy từ DB tại thời điểm đặt).

### 3.4. Nhóm Nội dung, Đánh giá & Chat Realtime
18. **`banners`**: Banner trang chủ (`name`, `description`, `statusId`, `image`).
19. **`blogs`**: Bài viết tin tức/hướng dẫn (`title`, `subjectId`, `shortdescription`, `contentMarkdown`, `contentHTML`, `userId`, `statusId`, `view`, `image`).
20. **`comments`**: Dùng chung cho đánh giá sản phẩm (`productId`, `star` 1–5, `image`) và bình luận blog (`blogId`, hỗ trợ reply qua `parentId`).
21. **`roommessages`**: Phòng chat 1-1 giữa khách hàng (`userOne`) và quản trị viên (`userTwo`).
22. **`messages`**: Tin nhắn trong phòng chat (`roomId`, `userId`, `text`, `unRead`).

### 3.5. Nhóm Kiểm toán Blockchain
23. **`blockchainlogs`**: Sổ nhật ký bất biến lưu cục bộ làm hàng đợi đồng bộ lên Smart Contract:
    - `tableName`, `recordId`, `action` (`create`/`update`/`delete`)
    - `dataSnapshot` (`LONGTEXT` — Canonical JSON của dữ liệu bản ghi, đã loại bỏ trường mật khẩu/token)
    - `hash` (`VARCHAR(66)` `UNIQUE` — `0x` + SHA-256)
    - `previousHash` (`VARCHAR(66)` — liên kết chuỗi băm với bản ghi trước đó, bản ghi đầu nối `GENESIS_HASH = 0x00...00`)
    - Thông tin neo on-chain & đo lường: `txHash`, `blockHash`, `blockNumber`, `onChainLogId`, `senderAddress`, `gasUsed`, `gasPriceWei`, `syncedAt`, `syncStatus` (`PENDING`/`SYNCED`/`FAILED`), `errorMessage`.

---

## 4. Chiến lược Indexing (Tối ưu truy vấn)

Các chỉ mục được định nghĩa ngay trong migration [`backend/src/migrations/20250101000001-create-initial-schema.js`](../backend/src/migrations/20250101000001-create-initial-schema.js):

| Bảng | Tên Index | Cột | Mục đích |
|---|---|---|---|
| `allcodes` | `idx_allcodes_type` | `(type)` | Lọc nhanh danh mục, kích cỡ, thương hiệu |
| `users` | `idx_users_phonenumber`, `idx_users_role_status` | `(phonenumber)`, `(roleId, statusId)` | Tìm kiếm user theo SĐT & lọc theo quyền/trạng thái |
| `products` | `idx_products_filter`, `idx_products_view` | `(statusId, categoryId, brandId)`, `(view)` | Lọc sản phẩm trang Shop & sản phẩm nổi bật |
| `orderproducts` | `idx_orderproducts_status_updated`, `idx_orderproducts_shipperId`, `idx_orderproducts_paypalOrderId` | `(statusId, updatedAt)`, `(shipperId)`, `(paypalOrderId)` | Thống kê doanh thu/lợi nhuận theo ngày/tháng & đối soát thanh toán |
| `voucheruseds` | `uq_voucheruseds_voucher_user` (`UNIQUE`) | `(voucherId, userId)` | Chống race condition khi khách lưu cùng 1 voucher nhiều lần |
| `messages` | `idx_messages_room_created` | `(roomId, createdAt)` | Tải lịch sử tin nhắn theo phòng chat nhanh chóng |
| `blockchainlogs` | `idx_blockchainlogs_sync`, `idx_blockchainlogs_target` | `(syncStatus, id)`, `(tableName, recordId)` | Worker đồng bộ $O(1)$ chỉ lấy các bản ghi `PENDING` và tra cứu lịch sử theo đối tượng |

---

## 5. Khởi tạo & Seed dữ liệu

```bash
cd backend
npm run migrate   # Chạy migration tạo toàn bộ 23 bảng + FK + Index
npm run seed      # Nạp dữ liệu Allcode (Roles, Status, Gender, Size, Category, Brand) + tài khoản Admin mặc định
```
