# Sơ đồ Kiến trúc & Quy trình Hệ thống (Architecture Diagrams)

Tài liệu này tổng hợp đầy đủ các sơ đồ kỹ thuật chuẩn Mermaid phục vụ báo cáo và slide bảo vệ đồ án tốt nghiệp **DATN-Ecommerce-Blockchain**.

---

## 1. Kiến trúc Tổng thể Hệ thống (System Architecture)

```mermaid
flowchart TB
    subgraph Browser["Trình duyệt Người dùng (Desktop & Mobile)"]
        SF["Storefront SPA (React 18 + Vite 6)\nInstant Search · Filters · Wishlist · Order Tracking"]
        AD["Admin Portal (React 18 Lazy Bundle)\nDashboard · Orders · Audit Dashboard · 3-Layer Verify"]
    end

    subgraph Edge["Reverse Proxy — Nginx (Port 5000)"]
        NGX["Static Dist + SPA Fallback\nProxy /api, /uploads, /socket.io"]
    end

    subgraph Core["Backend API Server — Node.js 24 / Express (Port 8063)"]
        MW["Security Layer\nHelmet · CORS Allowlist · RateLimit · JWT RBAC"]
        DOCS["OpenAPI 3.0.3 & Swagger Explorer\n/api/docs · /api/docs/openapi.json"]
        ORD["Order & Payment Engine\nACID Tx · FOR UPDATE · 30m Expiry Worker"]
        REC["Hybrid Recommender Engine\nShrinkage Item-CF + Content + Popularity"]
        HOOK["Sequelize Audit Hooks\nCanonical SHA-256 + Hash Chain"]
        SYNC["BlockchainSyncWorker\nBatch 50 · Mutex · Auto RPC Recovery"]
        SIO["Socket.IO Server\nJWT Handshake · Room Isolation"]
    end

    subgraph Storage["Lưu trữ & Mạng Blockchain"]
        DB[("MySQL 8.0\n23 bảng chuẩn hóa · FK · Indexes")]
        CHAIN["Ethereum EVM / Ganache (Port 8545)\nBlockchainLog.sol (Ownable + Batch)"]
        PAY["Payment Gateways\nVNPay HMAC-SHA512 · PayPal Orders v2"]
    end

    SF --> NGX
    AD --> NGX
    NGX --> MW
    NGX --> SIO
    MW --> DOCS
    MW --> ORD
    MW --> REC
    ORD --> DB
    ORD --> PAY
    REC --> DB
    SIO --> DB
    DB --> HOOK
    HOOK --> DB
    SYNC --> DB
    SYNC --> CHAIN
```

---

## 2. Sơ đồ Quan hệ Thực thể (Entity-Relationship Diagram — 23 bảng)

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
    users ||--o{ orderproducts : "ships"
    users ||--o{ roommessages : "participates"
    users ||--o{ messages : "sends"

    products ||--o{ productdetails : "variants"
    products ||--o{ comments : "reviews"
    productdetails ||--o{ productdetailsizes : "sizes_stock"
    productdetails ||--o{ productimages : "images"

    productdetailsizes ||--o{ shopcarts : "cart_item"
    productdetailsizes ||--o{ orderdetails : "order_line"
    productdetailsizes ||--o{ receiptdetails : "receipt_line"

    addressusers ||--o{ orderproducts : "shipping_addr"
    typeships ||--o{ orderproducts : "shipping_method"
    typevouchers ||--o{ vouchers : "voucher_rule"
    vouchers ||--o{ voucheruseds : "wallet_entry"
    vouchers ||--o{ orderproducts : "applied_voucher"
    orderproducts ||--o{ orderdetails : "contains"

    suppliers ||--o{ receipts : "supplies"
    receipts ||--o{ receiptdetails : "lines"
    blogs ||--o{ comments : "blog_comments"
    roommessages ||--o{ messages : "chat_messages"

    blockchainlogs {
        int id PK
        string tableName
        int recordId
        string action
        longtext dataSnapshot
        string hash UK
        string previousHash
        string txHash
        string blockHash
        bigint blockNumber
        bigint onChainLogId
        bigint gasUsed
        string gasPriceWei
        datetime syncedAt
        enum syncStatus
    }
```

---

## 3. Sequence Diagram — Đặt hàng ACID & Tự động Hoàn kho sau 30 phút

```mermaid
sequenceDiagram
    autonumber
    participant C as Customer (Browser)
    participant API as OrderService (Express)
    participant DB as MySQL (InnoDB Transaction)
    participant GW as VNPay / PayPal Gateway
    participant EXP as ExpiryWorker (Every 60s)

    C->>API: POST /api/payment-order-vnpay (addressUserId, typeShipId, voucherId, items)
    API->>DB: BEGIN TRANSACTION
    API->>DB: Lock ShopCart & verify reviewed items match (else HTTP 409)
    API->>DB: SELECT ProductDetailSize ... ORDER BY id FOR UPDATE
    API->>DB: Decrement stock & validate Voucher (window, quota, minValue)
    API->>DB: Recompute subtotal, shippingFee, discountAmount, totalPrice
    API->>DB: INSERT OrderProduct (status=S3, paymentStatus=PENDING) + OrderDetail
    API->>DB: Audit Hook -> INSERT blockchainlogs (SHA-256 hash chain, PENDING)
    API->>DB: COMMIT
    API-->>C: Return signed payment redirect URL

    alt Thanh toán thành công trong 30 phút
        GW->>API: GET /api/vnpay_ipn (HMAC-SHA512 + amount)
        API->>DB: Lock OrderProduct FOR UPDATE -> paymentStatus = PAID
        API-->>GW: RspCode 00
    else Bỏ dở quá 30 phút (không thanh toán)
        EXP->>DB: Query orders WHERE S3 & PENDING & age >= 30m
        EXP->>DB: Lock each order FOR UPDATE -> status=S7, paymentStatus=FAILED
        EXP->>DB: Restore ProductDetailSize.stock & VoucherUsed.status=0
        Note over EXP,GW: Nếu callback đến muộn sau khi hủy, hệ thống từ chối mở lại đơn và ghi log đối soát
    end
```

---

## 4. Sequence Diagram — Đồng bộ Blockchain, Tự phục hồi RPC & Kiểm chứng 3 lớp

```mermaid
sequenceDiagram
    autonumber
    participant AD as Admin (Audit Dashboard)
    participant API as Express Audit Service
    participant DB as MySQL (blockchainlogs)
    participant W as BlockchainSyncWorker
    participant SC as Smart Contract (BlockchainLog.sol)

    Note over W,SC: Tình huống RPC tạm mất kết nối
    W->>SC: initBlockchain() / eth_blockNumber
    SC--xW: Connection refused
    W-->>DB: Giữ nguyên bản ghi ở trạng thái PENDING (không làm gián đoạn bán hàng)

    Note over W,SC: RPC hoạt động trở lại (Auto-Recovery)
    W->>SC: Kết nối lại & kiểm tra hashExists(dataHash) [O(1)]
    W->>SC: addLogBatch(tables, recordIds, actions, hashes, prevHashes)
    SC-->>W: Receipt (txHash, blockNumber, gasUsed, gasPrice, LogAdded events)
    W->>DB: UPDATE syncStatus=SYNCED, gasUsed, gasPriceWei, syncedAt

    Note over AD,SC: Kiểm chứng toàn vẹn 3 lớp (Tamper Detection)
    AD->>API: GET /api/blockchain/verify/:id
    API->>DB: Đọc bản ghi hiện tại & bản ghi liền trước
    API->>API: Lớp 1: Tính lại SHA-256 Canonical JSON so với storedHash
    API->>API: Lớp 2: Kiểm tra previousHash == prevRow.hash
    API->>SC: Lớp 3: verifyHash(onChainLogId, recomputedHash) & hashExists(recomputedHash)
    SC-->>API: true / false
    API-->>AD: Verdict = VERIFIED (3/3) | UNCONFIRMED (chưa lên chuỗi) | MISMATCH (bị chỉnh sửa!)
```

---

## 5. Quy trình Gợi ý Sản phẩm Lai (Hybrid Recommender Pipeline)

```mermaid
flowchart LR
    subgraph Signals["Nguồn tín hiệu từ MySQL"]
        P["Lịch sử mua hàng\n(OrderDetail không hủy\n+ suy giảm theo thời gian)"]
        R["Đánh giá sản phẩm\n(Comment 1-5 sao\nchuẩn hóa có dấu)"]
        M["Thuộc tính sản phẩm\n(Category · Brand · LogPrice · View)"]
    end

    subgraph Engine["Hybrid Scoring Engine (recommenderService.js)"]
        CF["Shrinkage Item-CF\ncos(A,B) * n / (n + 3)"]
        CB["Content Affinity\n0.55 Cat + 0.30 Brand + 0.15 Price"]
        CTX["Context Product Boost\n(khi xem chi tiết sản phẩm)"]
        POP["Bayesian Popularity Prior\nRating + Purchases + Views"]
    end

    subgraph Output["Kết quả xếp hạng"]
        RANK["Loại trừ sản phẩm đã mua/đánh giá\nTrộn trọng số có điều kiện\nTrả về Top-K sản phẩm"]
    end

    P --> CF
    R --> CF
    P --> CB
    R --> CB
    M --> CB
    M --> CTX
    M --> POP
    P --> POP
    R --> POP

    CF --> RANK
    CB --> RANK
    CTX --> RANK
    POP --> RANK
```
