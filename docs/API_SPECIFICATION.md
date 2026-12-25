# Đặc tả REST API & Socket.IO (API Specification)

Tài liệu này liệt kê đầy đủ các endpoint REST API (định nghĩa tại [`backend/src/routes/api.js`](../backend/src/routes/api.js)), ma trận phân quyền RBAC, chuẩn mã phản hồi HTTP và giao thức Socket.IO realtime của hệ thống **DATN-Ecommerce-Blockchain**.

---

## 1. Quy ước chung

- **Base URL (Local):** `http://localhost:8063/api` (qua Docker Nginx Proxy: `http://localhost:5000/api`)
- **Xác thực:** Header `Authorization: Bearer <accessToken>`
- **Giới hạn payload JSON:** Tối đa `2MB` (riêng upload ảnh dùng `multipart/form-data` tại `/api/upload`, tối đa `5MB`).
- **Chuẩn phản hồi:**
  - Thành công (`200` / `201`): `{ "errCode": 0, "errMessage": "OK", "data": ..., "count"?: number }`
  - Lỗi đầu vào / nghiệp vụ (`400`, `401`, `403`, `404`, `409`): `{ "errCode": <khác 0>, "errMessage": "<mô tả>" }`
  - Lỗi hệ thống (`500`): `{ "errCode": -1, "errMessage": "Internal server error" }` (không rò rỉ stack trace ở production)

### Ký hiệu mức phân quyền
| Mức | Middleware | Mô tả |
|---|---|---|
| `Public` | Không yêu cầu token | Truy cập công khai (có áp dụng `authRateLimiter` trên các API đăng nhập/đăng ký/quên mật khẩu) |
| `Optional` | `optionalAuth` | Công khai, nhưng nhận diện `req.user` nếu có token hợp lệ |
| `User` | `verifyTokenUser` | Người dùng đã đăng nhập & `statusId === 'S1'`, kiểm tra quyền sở hữu `req.user.id` |
| `Shipper` | `verifyTokenShipper` | Vai trò `R1`, `R3` hoặc `R4` |
| `Admin` | `verifyTokenAdmin` | Vai trò `R1` (Admin) hoặc `R4` (Nhân viên/Saler) |
| `SuperAdmin` | `verifyTokenSuperAdmin` | Chỉ vai trò `R1` |

---

## 2. Hệ thống & Tải ảnh

| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/api/health` | `Public` | Kiểm tra tình trạng Server, kết nối MySQL và trạng thái kết nối Blockchain |
| `GET` | `/api/docs` | `Public` | Giao diện Swagger / OpenAPI 3.0.3 Explorer tương tác (hỗ trợ tìm kiếm & Try it out) |
| `GET` | `/api/docs/openapi.json` | `Public` | Đặc tả OpenAPI 3.0.3 chuẩn JSON (xuất tĩnh tại [`docs/openapi.json`](./openapi.json)) |
| `POST` | `/api/upload` | `User` | Upload ảnh `multipart/form-data` (trường `file`, MIME `jpeg/png/webp/gif`, tối đa `5MB`) → trả `{ errCode: 0, url: "/uploads/<uuid>.<ext>" }` |

---

## 3. Tài khoản & Xác thực (User & Auth)

| Method | Endpoint | Quyền | Ghi chú bảo mật |
|---|---|---|---|
| `POST` | `/api/create-new-user` | `Optional` + RateLimit | Đăng ký tài khoản; luôn ép `roleId = 'R2'` trừ khi caller là `R1` |
| `POST` | `/api/login` | `Public` + RateLimit | Đăng nhập bằng email + mật khẩu; trả `SafeUser` (không chứa `password`/`usertoken`) & JWT (hạn `3d` chuẩn Unix seconds) |
| `POST` | `/api/auth/social-login` | `Public` + RateLimit | Xác thực Google/Facebook bằng Firebase `idToken` qua `firebase-admin` (không dùng mật khẩu cứng) |
| `POST` | `/api/auth/register-phone` | `Public` + RateLimit | Đăng ký sau khi xác thực Firebase Phone Auth `idToken` phía server |
| `PUT` | `/api/update-user` | `User` | Chỉ cập nhật chính `req.user.id` (không được tự đổi `roleId`/`statusId`); `R1` được sửa user bất kỳ |
| `DELETE` | `/api/delete-user` | `SuperAdmin` | Xóa tài khoản theo `id` |
| `POST` | `/api/changepassword` | `User` | Đổi mật khẩu của chính `req.user.id` (kiểm tra mật khẩu cũ + băm salt mới) |
| `GET` | `/api/get-all-user` | `Admin` | Danh sách user có phân trang & tìm theo SĐT (đã qua `serializeUser`) |
| `GET` | `/api/get-detail-user-by-id` | `User` | Chỉ xem chính mình (trừ `Admin`); loại bỏ tuyệt đối `password` và các token |
| `GET` | `/api/get-detail-user-by-email` | `Admin` | Tra cứu user theo email (đã khóa Admin & loại bỏ `password`) |
| `POST` | `/api/send-verify-email` | `User` + RateLimit | Gửi email chứa `verifyEmailToken` (TTL 15 phút) |
| `POST` | `/api/verify-email` | `User` | Xác thực `verifyEmailToken` + kiểm tra hạn dùng |
| `POST` | `/api/send-forgotpassword-email` | `Public` + RateLimit | Sinh `resetPasswordToken` riêng (TTL 15 phút) và gửi email |
| `POST` | `/api/forgotpassword-email` | `Public` + RateLimit | Đặt lại mật khẩu bằng `resetPasswordToken` hợp lệ |
| `GET` | `/api/check-phonenumber-email` | `Public` + RateLimit | Kiểm tra email/SĐT tồn tại |

---

## 4. Danh mục dùng chung (Allcode), Banner, Blog, TypeShip, Supplier

| Nhóm | Method & Endpoint | Quyền |
|---|---|---|
| **Allcode** | `GET /api/get-all-code`, `/api/get-list-allcode`, `/api/get-detail-all-code-by-id`, `/api/get-all-category-blog` | `Public` |
| **Allcode** | `POST /api/create-new-all-code`, `PUT /api/update-all-code`, `DELETE /api/delete-all-code` | `Admin` |
| **Banner** | `GET /api/get-all-banner`, `/api/get-detail-banner` | `Public` |
| **Banner** | `POST /api/create-new-banner`, `PUT /api/update-banner`, `DELETE /api/delete-banner` | `Admin` |
| **Blog** | `GET /api/get-all-blog`, `/api/get-detail-blog`, `/api/get-feature-blog`, `/api/get-new-blog` | `Public` |
| **Blog** | `POST /api/create-new-blog`, `PUT /api/update-blog`, `DELETE /api/delete-blog` | `Admin` |
| **TypeShip** | `GET /api/get-all-typeship`, `/api/get-detail-typeship` | `Public` |
| **TypeShip** | `POST /api/create-new-typeship`, `PUT /api/update-typeship`, `DELETE /api/delete-typeship` | `Admin` |
| **Supplier** | `GET /api/get-all-supplier`, `/api/get-detail-supplier`, `POST/PUT/DELETE` supplier | `Admin` |

---

## 5. Sản phẩm, Kho hàng & Đánh giá (Product, Receipt, Review/Comment)

| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/api/get-all-product-user` | `Public` | Danh sách sản phẩm đang hiển thị (`statusId = 'S1'`), lọc theo `categoryId`, `brandId`, `keyword`, sắp xếp |
| `GET` | `/api/get-all-product-admin` | `Admin` | Toàn bộ sản phẩm (cả đang ẩn `S2`) kèm biến thể & tồn kho |
| `GET` | `/api/get-detail-product-by-id` | `Public` | Chi tiết sản phẩm (tăng `view` không sinh rác blockchain log) |
| `GET` | `/api/get-product-feature`, `/api/get-product-new` | `Public` | Sản phẩm nổi bật / mới nhất |
| `GET` | `/api/get-product-recommend` | `Optional` | Gợi ý sản phẩm lai qua `recommenderService` (Implicit Purchases + Explicit Ratings + Shrinkage Item-CF + Content Affinity; hỗ trợ `userId`, `productId`, `limit`) |
| `GET` | `/api/get-product-shopcart` | `User` | Gợi ý sản phẩm liên quan theo giỏ hàng của `req.user.id` |
| `POST/PUT` | `/api/create-new-product`, `/api/update-product`, `/api/active-product`, `/api/unactive-product` | `Admin` | Quản lý sản phẩm gốc |
| `CRUD` | `/api/*-product-detail*`, `/api/*-product-detail-image*`, `/api/*-product-detail-size*` | `GET: Public` / `Write: Admin` | Quản lý biến thể, ảnh (URL) và kích cỡ/tồn kho `stock` |
| `CRUD` | `/api/get-all-receipt`, `/api/get-detail-receipt`, `/api/create-new-receipt`, `/api/create-new-detail-receipt`, `/api/update-receipt`, `/api/delete-receipt` | `Admin` | Phiếu nhập kho (tự động cộng/điều chỉnh `productdetailsizes.stock` trong Transaction) |
| `GET/POST/DELETE` | `/api/get-all-review-by-productId`, `/api/create-new-review`, `/api/reply-review`, `/api/delete-review` | `GET: Public`, `Write: User`, `Reply: Admin` | Đánh giá 1–5 sao sản phẩm (chỉ chủ review hoặc Admin được xóa) |
| `GET/POST/DELETE` | `/api/get-all-comment-by-blogId`, `/api/create-new-comment`, `/api/reply-comment`, `/api/delete-comment` | `GET: Public`, `Write: User`, `Reply: Admin` | Bình luận bài viết |

---

## 6. Giỏ hàng, Voucher, Đơn hàng & Thanh toán (Server-Authoritative)

| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| `POST/GET/DELETE` | `/api/add-shopcart`, `/api/get-all-shopcart-by-userId`, `/api/delete-item-shopcart` | `User` | Quản lý giỏ hàng của chính `req.user.id` (kiểm tra `quantity > 0` và tồn kho) |
| `CRUD` | `/api/*-typevoucher`, `/api/*-voucher` | `GET: Public` / `Write: Admin` | Quản lý loại voucher & mã voucher |
| `POST/GET` | `/api/save-user-voucher`, `/api/get-all-voucher-by-userid` | `User` | Lưu voucher vào ví (kiểm tra quota & hạn dùng) và xem ví voucher của `req.user.id` |
| `CRUD` | `/api/*-address-user*` | `User` | Quản lý sổ địa chỉ (chỉ cho phép trên địa chỉ thuộc `req.user.id`) |
| `POST` | `/api/create-new-order` | `User` | Đặt hàng COD: tính giá, phí ship, giảm giá 100% từ DB, khóa dòng & trừ tồn kho trong Transaction |
| `POST` | `/api/payment-order` | `User` | Tạo đơn `PENDING` (`PAYPAL`) trong DB & khởi tạo giao dịch **PayPal REST Orders v2** |
| `POST` | `/api/payment-order-success` | `User` | Capture giao dịch PayPal v2 phía server, kiểm tra `COMPLETED` & cập nhật đơn `PAID` idempotent |
| `POST` | `/api/payment-order-vnpay` | `User` | Tạo đơn `PENDING` (`VNPAY`, `txnRef` duy nhất) & ký URL VNPay bằng HMAC-SHA512 + thời gian thực |
| `GET` | `/api/vnpay_ipn` | `Public (VNPay)` | Server-to-server IPN callback: xác thực chữ ký `timingSafeEqual`, `vnp_ResponseCode === '00'`, khớp `vnp_Amount` |
| `POST` | `/api/vnpay_return` | `User` | Xác thực tham số VNPay return phía server & hoàn tất/hủy đơn an toàn |
| `GET` | `/api/get-all-order` | `Admin` | Danh sách toàn bộ đơn hàng có phân trang & lọc trạng thái |
| `GET` | `/api/get-detail-order` | `User` | Chi tiết đơn hàng kèm `statusHistory` đã lọc sạch cho khách (chỉ chủ đơn, Shipper phụ trách hoặc Admin được xem) |
| `GET` | `/api/get-all-order-by-user` | `User` | Lịch sử đơn hàng của chính `req.user.id` kèm `statusHistory` (`{ statusId, createdAt }`) |
| `PUT` | `/api/update-status-order` | `User` | Khách hàng chỉ được hủy (`S7`) đơn của mình đang ở `S3`; Admin/Shipper chuyển trạng thái `S3→S4→S5→S6/S7`; hủy đơn tự hoàn tồn kho từ DB |
| `PUT/GET` | `/api/confirm-order`, `/api/get-all-order-by-shipper`, `/api/update-image-order` | `Shipper` | Nhận giao đơn, xem đơn của shipper và cập nhật ảnh xác nhận giao hàng |

### Giữ hàng khi thanh toán online

Đơn PayPal và VNPay ở trạng thái S3 và PENDING giữ hàng tối đa 30 phút trước khi đủ điều kiện hủy. Mỗi phút, tiến trình nền kiểm tra tối đa 100 đơn, khóa từng đơn và kiểm tra lại trạng thái trước khi hoàn kho cùng voucher. Đơn COD và đơn đã thanh toán nằm ngoài quy trình này. Nếu cổng báo thành công sau khi đã hủy, hệ thống giữ nguyên trạng thái hủy và cần đối soát thủ công với cổng. Không tự động hoàn tiền. Khách theo dõi trạng thái giao hàng, nhân viên hoặc shipper xác nhận giao thành công.

### Xác nhận giỏ hàng trước khi tạo đơn

Storefront gửi cùng cấu trúc dữ liệu cho `/api/create-new-order`, `/api/payment-order` và `/api/payment-order-vnpay`. VNPay có thể kèm thông tin ngân hàng và ngôn ngữ.

```json
{
  "addressUserId": 7,
  "typeShipId": 1,
  "voucherId": null,
  "note": "",
  "items": [{ "productDetailSizeId": 42, "quantity": 2 }]
}
```

- `items` chứa toàn bộ biến thể và số lượng người mua vừa xem. Máy chủ khóa giỏ hàng đang hoạt động của người dùng, cộng số lượng theo từng biến thể và đối chiếu hai danh sách trước khi trừ kho. Giá, phí vận chuyển và giảm giá lấy từ database.
- Danh sách rỗng, ID hoặc số lượng không phải số nguyên dương trả về HTTP 400. Khi giỏ đã thay đổi hoặc đã được thanh toán, API trả HTTP 409 với `errCode` bằng `13`. Giao diện tải lại giỏ để người mua xác nhận lại.
- Khi thiếu trường `items`, API vẫn hỗ trợ `arrDataShopCart` và `result` của PayPal từ phiên bản cũ, hoặc đọc giỏ hiện tại.
- Lịch sử đơn ưu tiên `realPrice` trên từng dòng và `totalPrice`, `shippingFee`, `discountAmount` đã lưu lúc đặt hàng. Thay đổi bảng giá sau đó không làm đổi số tiền trên đơn.

---

## 7. Thống kê & Blockchain Audit Log

| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/api/get-count-card-statistic` | `Admin` | Đếm nhanh tổng đơn hàng, đánh giá, sản phẩm, thành viên |
| `GET` | `/api/get-count-status-order` | `Admin` | Thống kê tỷ lệ trạng thái đơn hàng theo ngày/tháng/năm |
| `GET` | `/api/get-statistic-by-month`, `/api/get-statistic-by-day` | `Admin` | Biểu đồ doanh thu theo tháng / ngày (SQL aggregation) |
| `GET` | `/api/get-statistic-overturn`, `/api/get-statistic-profit`, `/api/get-statistic-stock-product` | `Admin` | Báo cáo doanh thu, lợi nhuận (tránh chia 0) và tồn kho |
| `GET` | `/api/get-all-blockchainlog` | `Admin` | Danh sách audit log lưu trong MySQL kèm `syncStatus`, `hash`, `previousHash`, `txHash`, `blockNumber` |
| `GET` | `/api/get-all-blockchainlogLC` | `Admin` | Đọc phân trang trực tiếp từ Smart Contract qua `getLogs(offset, limit)` |
| `POST` | `/api/blockchain/sync` | `Admin` | Kích hoạt đồng bộ tức thì các bản ghi `PENDING` lên Blockchain (có mutex chống trùng) |
| `GET` | `/api/blockchain/verify/:id` | `Admin` | Kiểm chứng toàn vẹn 3 lớp (Snapshot Hash ↔ Local Hash Chain ↔ On-Chain `verifyHash`) |

---

## 8. Trò chuyện Realtime (REST & Socket.IO)

### REST Endpoints
- `POST /api/create-new-room` (`User`), `POST /api/sendMessage` (`User`), `GET /api/loadMessage` (`User` — kiểm tra thành viên phòng), `GET /api/listRoomOfUser` (`User`), `GET /api/listRoomOfAdmin` (`Admin`).

### Giao thức Socket.IO (`ws://localhost:8063`)
1. **Kết nối & Xác thực**:
   ```js
   const socket = io(BACKEND_URL, { auth: { token: accessToken } });
   ```
   Middleware `io.use(...)` xác thực JWT và kiểm tra `user.statusId === 'S1'`; từ chối kết nối nếu token thiếu hoặc không hợp lệ.
2. **Sự kiện hỗ trợ**:
   - `joinRoom` (`roomId`): Kiểm tra `socket.user` thuộc phòng (hoặc Admin) rồi gọi `socket.join('room:' + roomId)`.
   - `sendDataClient` (`{ roomId, text }`): Lưu tin nhắn với `userId = socket.user.id` và chỉ phát tới `io.to('room:' + roomId).emit('sendDataServer', savedMessage)`.
   - `loadRoomClient`: Thông báo cập nhật danh sách phòng chỉ tới các socket liên quan (không broadcast toàn hệ thống).
