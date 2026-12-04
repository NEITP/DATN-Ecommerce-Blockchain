# Kiến trúc Tích hợp Blockchain & Audit Log Toàn vẹn Dữ liệu

Tài liệu này trình bày chi tiết thiết kế mô-đun **Blockchain Audit Log** — điểm nhấn kỹ thuật của đồ án — nhằm chứng minh khả năng **phát hiện sửa đổi trái phép dữ liệu (Tamper-Evidence)** trên các bảng nghiệp vụ nhạy cảm (đơn hàng, tồn kho, nhập hàng, tài khoản, voucher) với chi phí gas tối ưu và hiệu năng cao.

---

## 1. Phân tích nhược điểm phiên bản cũ & Giải pháp cải tiến

| Vấn đề ở phiên bản cũ | Hậu quả thực tế | Giải pháp trong phiên bản mới |
|---|---|---|
| `addLog()` là `public` không có kiểm soát quyền | Bất kỳ địa chỉ ví nào cũng có thể ghi log giả hoặc spam Smart Contract | Áp dụng cơ chế **`Ownable` + `authorizedWriters`** (`onlyOwner` / `onlyAuthorized`) |
| Chỉ băm `tableName-recordId-action-previousHash`, **không băm nội dung bản ghi** | Nếu kẻ tấn công sửa giá đơn hàng hoặc quyền user trực tiếp trong MySQL, hash vẫn hợp lệ 100% | Băm **Canonical JSON Snapshot** của toàn bộ trường nghiệp vụ (đã loại bỏ mật khẩu/token nhạy cảm) + metadata + `previousHash` |
| Cột `previousHash` không tồn tại trong model `BlockchainLog` | Chuỗi băm bị đứt đoạn hoàn toàn, Sequelize âm thầm bỏ qua cột | Bổ sung đầy đủ `previousHash`, `dataSnapshot`, `txHash`, `blockHash`, `blockNumber`, `onChainLogId`, `syncStatus` |
| Lưu nhiều `string` động on-chain & không có `indexed` trong Event | Tiêu tốn gas rất lớn, không lọc được event theo bảng hoặc mã bản ghi | Dùng **`bytes32`** cho `dataHash`/`previousHash`, **`enum Action` (`uint8`)**, 3 trường `indexed` trên `LogAdded` và hỗ trợ **`addLogBatch()`** (gom tới 50 log/giao dịch) |
| Thuật toán đồng bộ `runSync()` duyệt $O(N \times M)$ gọi RPC tuần tự | 1.000 bản ghi phát sinh ~1.000.000 lệnh `eth_call` làm treo hệ thống | Đồng bộ gia tăng (incremental) độ phức tạp **$O(K)$** với chỉ mục `(syncStatus, id)`, mutex chống trùng và kiểm tra trùng on-chain $O(1)$ qua `mapping(bytes32 => bool) hashExists` |
| Mọi lượt xem (`GET`) sản phẩm/blog tăng `view` đều ghi blockchain | Sinh rác giao dịch liên tục kể cả khi chỉ đọc dữ liệu | Giới hạn danh sách `AUDITED_MODELS` (10 bảng cốt lõi) và tự động bỏ qua cập nhật chỉ đổi `view`/`updatedAt` |
| Lỗi `BigInt` (`0n === 0`) và hardcode Ganache local | Hỏng API đọc on-chain với Web3 v4 và không thể triển khai sang testnet | Chuyển sang **`ethers` v6**, xử lý `BigInt` chuẩn xác, phân trang on-chain bằng `getLogs(offset, limit)`, đọc cấu hình RPC & Private Key qua `.env` |

---

## 2. Kiến trúc tổng thể & Luồng xử lý

```mermaid
sequenceDiagram
    autonumber
    participant Client as Admin / Customer
    participant API as Express Service (DB Transaction)
    participant Hook as Sequelize Audit Hook
    participant MySQL as MySQL (blockchainlogs)
    participant Worker as BlockchainSyncWorker
    participant SC as Smart Contract (BlockchainLog.sol)

    Client->>API: Thực hiện nghiệp vụ (Tạo đơn / Nhập kho / Sửa giá / Đổi quyền)
    API->>MySQL: Ghi dữ liệu nghiệp vụ trong Transaction
    MySQL-->>Hook: Kích hoạt afterCreate / afterBulkCreate / afterUpdate / afterDestroy
    Hook->>MySQL: Khóa dòng mới nhất (ORDER BY id DESC FOR UPDATE) lấy previousHash
    Hook->>Hook: Tính SHA-256 Canonical Snapshot + previousHash -> bytes32 hash
    Hook->>MySQL: Lưu bản ghi vào blockchainlogs (syncStatus = 'PENDING')
    API-->>Client: Trả phản hồi HTTP ngay lập tức (không chờ block confirmation)

    loop Định kỳ (30s) hoặc Admin bấm "Đồng bộ ngay"
        Worker->>MySQL: SELECT * FROM blockchainlogs WHERE syncStatus='PENDING' LIMIT 50
        Worker->>SC: Kiểm tra idempotency bằng hashExists(dataHash) [O(1)]
        Worker->>SC: Gửi addLogBatch(...) / addLog(...) bằng ví authorizedWriter
        SC-->>Worker: Transaction Receipt + Event LogAdded(logId, tableKey, recordId, ...)
        Worker->>MySQL: Cập nhật txHash, blockHash, blockNumber, onChainLogId, syncStatus='SYNCED'
    end
```

---

## 3. Thuật toán băm toàn vẹn & Chuỗi băm (Canonical Hash Chain)

Cài đặt tại [`backend/src/utils/hash.js`](../backend/src/utils/hash.js) và [`backend/src/hooks/blockchainLogHook.js`](../backend/src/hooks/blockchainLogHook.js):

1. **Chuẩn hóa dữ liệu (Canonical JSON — `stableStringify`)**:
   - Đệ quy sắp xếp toàn bộ key theo thứ tự bảng chữ cái (`Object.keys(obj).sort()`) và chuẩn hóa kiểu `Date`/`BigInt` → đảm bảo cùng một bản ghi luôn sinh ra **cùng một chuỗi JSON duy nhất** bất kể thứ tự thuộc tính trong bộ nhớ.
   - Loại bỏ các trường bí mật trước khi lưu snapshot (`password`, `usertoken`, `verifyEmailToken`, `resetPasswordToken`, ...).
2. **Công thức tính Hash (`bytes32`)**:
   $$\text{dataHash} = \text{0x} \parallel \text{SHA-256}\Big(\text{canonicalJSON}(\{\text{tableName}, \text{recordId}, \text{action}, \text{dataSnapshot}, \text{previousHash}\})\Big)$$
   - Bản ghi đầu tiên sử dụng `GENESIS_HASH = 0x0000000000000000000000000000000000000000000000000000000000000000`.
   - Mọi bản ghi sau móc nối với `hash` của bản ghi ngay trước (`ORDER BY id DESC` kèm `FOR UPDATE` trong Transaction) để tránh rẽ nhánh (fork) khi có nhiều ghi đồng thời.
3. **Danh sách 10 bảng nghiệp vụ được kiểm toán (`AUDITED_MODELS`)**:
   - `OrderProduct`, `OrderDetail`, `Receipt`, `ReceiptDetail`, `User`, `Product`, `ProductDetail`, `ProductDetailSize`, `Voucher`, `TypeVoucher`.

---

## 4. Thiết kế Smart Contract (`BlockchainLog.sol`)

File mã nguồn: [`blockchain/contracts/BlockchainLog.sol`](../blockchain/contracts/BlockchainLog.sol) (Solidity `^0.8.20`, biên dịch với Optimizer `runs: 200`).

### 4.1. Cấu trúc dữ liệu & Phân quyền
- `owner` (`address public`): Địa chỉ chủ hợp đồng, có quyền chuyển quyền (`transferOwnership`) và cấp/thu hồi quyền ghi (`setWriter(address, bool)`).
- `authorizedWriters` (`mapping(address => bool)`): Chỉ địa chỉ ví Backend được cấp phép mới gọi được `addLog` / `addLogBatch`.
- `hashExists` (`mapping(bytes32 => bool)`) & `hashToLogId` (`mapping(bytes32 => uint256)`): Chống ghi trùng bản ghi trong thời gian **$O(1)$**.
- `latestHash` (`bytes32 public`): Lưu đầu chuỗi băm mới nhất trên blockchain.

### 4.2. Các hàm chính
| Hàm | Quyền | Chức năng |
|---|---|---|
| `addLog(tableName, recordId, action, dataHash, previousHash)` | `onlyAuthorized` | Ghi 1 bản ghi audit log lên chain, phát event `LogAdded` |
| `addLogBatch(tableNames[], recordIds[], actions[], dataHashes[], previousHashes[])` | `onlyAuthorized` | Ghi tối đa 50 bản ghi trong **1 giao dịch duy nhất** để tiết kiệm gas |
| `getLog(logId)` | `view` | Lấy chi tiết 1 bản ghi theo ID |
| `getLogs(offset, limit)` | `view` | Đọc phân trang trực tiếp trên chain cho trang Admin |
| `verifyHash(logId, expectedHash)` | `view` | Trả về `true` nếu hash lưu tại `logId` khớp chính xác `expectedHash` |
| `getLogCount()` | `view` | Tổng số bản ghi đã neo lên blockchain |

---

## 5. Quy trình kiểm chứng chống giả mạo (Live Tamper Verification)

Trang Quản trị (`Admin → Quản lý Blockchain Log`) hỗ trợ nút **"Kiểm tra toàn vẹn"** gọi `GET /api/blockchain/verify/:id`. Backend thực hiện kiểm chứng 3 lớp độc lập:

1. **Lớp 1 — Toàn vẹn nội dung Snapshot**: Tính lại `recomputedHash` từ `(tableName, recordId, action, dataSnapshot, previousHash)` trong MySQL và so sánh với `hash` đang lưu trong bảng `blockchainlogs`.
2. **Lớp 2 — Toàn vẹn chuỗi băm cục bộ**: Kiểm tra `previousHash` của bản ghi hiện tại có khớp chính xác với `hash` của bản ghi liền trước (`id < currentId`) hay không.
3. **Lớp 3 — Đối chiếu bất biến On-Chain**: Gọi `contract.verifyHash(onChainLogId, recomputedHash)` và `contract.hashExists(recomputedHash)` trên Smart Contract.

> **Kịch bản demo bảo vệ đồ án**:
> 1. Tạo một đơn hàng mới → bản ghi được ghi vào `blockchainlogs` và đồng bộ lên Ganache (`syncStatus = SYNCED`).
> 2. Bấm **"Kiểm tra toàn vẹn"** → hệ thống báo **Hợp lệ (3/3 lớp khớp)**.
> 3. Thử sửa trực tiếp giá tiền trong cột `dataSnapshot` hoặc `hash` ở MySQL Workbench/CLI → bấm **"Kiểm tra toàn vẹn"** lại → hệ thống lập tức phát hiện **Dữ liệu đã bị chỉnh sửa trái phép (Tampered)** vì hash tính lại không còn khớp với chữ ký bất biến trên Blockchain!

---

## 6. Biên dịch, kiểm thử & triển khai Contract

```bash
cd blockchain
npm install
npm run compile   # Biên dịch BlockchainLog.sol -> artifacts/BlockchainLog.json
npm test          # Chạy unit test kiểm tra ABI, bytecode, phân quyền & mã hóa tham số
npm run deploy    # Triển khai lên Ganache/Sepolia -> ghi artifacts/deployment.json
```
