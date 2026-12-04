// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title BlockchainLog
 * @notice Tamper-evident audit log registry for E-Commerce critical database mutations.
 * @dev Fixes all vulnerabilities of the legacy contract:
 *  - Role-based access control (owner + authorized backend writers)
 *  - O(1) duplicate hash prevention via `hashExists` mapping
 *  - On-chain hash chain tracking (`previousHash` & `latestHash`)
 *  - Fixed-size `bytes32` hashes & `enum Action` instead of unbounded strings
 *  - Indexed `LogAdded` event parameters for efficient RPC filtering
 *  - Paginated reads (`getLogs`) and batch insertion (`addLogBatch`)
 */
contract BlockchainLog {
    enum Action {
        CREATE,
        UPDATE,
        DELETE
    }

    struct LogEntry {
        bytes32 dataHash;
        bytes32 previousHash;
        uint256 recordId;
        uint64 timestamp;
        address sender;
        Action action;
        string tableName;
    }

    address public owner;
    mapping(address => bool) public authorizedWriters;

    uint256 public logCounter;
    bytes32 public latestHash;

    mapping(uint256 => LogEntry) private logs;
    mapping(bytes32 => bool) public hashExists;
    mapping(bytes32 => uint256) public hashToLogId;

    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event WriterUpdated(address indexed writer, bool authorized);
    event LogAdded(
        uint256 indexed logId,
        bytes32 indexed tableKey,
        uint256 indexed recordId,
        string tableName,
        Action action,
        bytes32 dataHash,
        bytes32 previousHash,
        address sender,
        uint64 timestamp
    );

    modifier onlyOwner() {
        require(msg.sender == owner, "BlockchainLog: caller is not owner");
        _;
    }

    modifier onlyAuthorized() {
        require(authorizedWriters[msg.sender], "BlockchainLog: caller is not authorized");
        _;
    }

    constructor() {
        owner = msg.sender;
        authorizedWriters[msg.sender] = true;
        emit OwnershipTransferred(address(0), msg.sender);
        emit WriterUpdated(msg.sender, true);
    }

    function transferOwnership(address _newOwner) external onlyOwner {
        require(_newOwner != address(0), "BlockchainLog: zero address");
        address oldOwner = owner;
        owner = _newOwner;
        authorizedWriters[_newOwner] = true;
        emit OwnershipTransferred(oldOwner, _newOwner);
        emit WriterUpdated(_newOwner, true);
    }

    function setWriter(address _writer, bool _authorized) external onlyOwner {
        require(_writer != address(0), "BlockchainLog: zero address");
        authorizedWriters[_writer] = _authorized;
        emit WriterUpdated(_writer, _authorized);
    }

    /**
     * @notice Anchor a single database audit hash on-chain.
     */
    function addLog(
        string calldata _tableName,
        uint256 _recordId,
        Action _action,
        bytes32 _dataHash,
        bytes32 _previousHash
    ) public onlyAuthorized returns (uint256 logId) {
        require(bytes(_tableName).length > 0 && bytes(_tableName).length <= 64, "BlockchainLog: invalid tableName");
        require(_dataHash != bytes32(0), "BlockchainLog: empty dataHash");
        require(!hashExists[_dataHash], "BlockchainLog: duplicate hash");

        logId = logCounter;
        uint64 ts = uint64(block.timestamp);

        logs[logId] = LogEntry({
            dataHash: _dataHash,
            previousHash: _previousHash,
            recordId: _recordId,
            timestamp: ts,
            sender: msg.sender,
            action: _action,
            tableName: _tableName
        });

        hashExists[_dataHash] = true;
        hashToLogId[_dataHash] = logId;
        latestHash = _dataHash;
        logCounter = logId + 1;

        emit LogAdded(
            logId,
            keccak256(bytes(_tableName)),
            _recordId,
            _tableName,
            _action,
            _dataHash,
            _previousHash,
            msg.sender,
            ts
        );
    }

    /**
     * @notice Anchor multiple database audit hashes in one transaction to save gas.
     */
    function addLogBatch(
        string[] calldata _tableNames,
        uint256[] calldata _recordIds,
        Action[] calldata _actions,
        bytes32[] calldata _dataHashes,
        bytes32[] calldata _previousHashes
    ) external onlyAuthorized returns (uint256 firstLogId, uint256 count) {
        count = _dataHashes.length;
        require(count > 0 && count <= 50, "BlockchainLog: invalid batch size");
        require(
            _tableNames.length == count &&
            _recordIds.length == count &&
            _actions.length == count &&
            _previousHashes.length == count,
            "BlockchainLog: array length mismatch"
        );

        firstLogId = logCounter;
        for (uint256 i = 0; i < count; i++) {
            addLog(_tableNames[i], _recordIds[i], _actions[i], _dataHashes[i], _previousHashes[i]);
        }
    }

    function getLog(uint256 _logId)
        external
        view
        returns (
            string memory tableName,
            uint256 recordId,
            Action action,
            bytes32 dataHash,
            bytes32 previousHash,
            address sender,
            uint64 timestamp
        )
    {
        require(_logId < logCounter, "BlockchainLog: log does not exist");
        LogEntry storage entry = logs[_logId];
        return (
            entry.tableName,
            entry.recordId,
            entry.action,
            entry.dataHash,
            entry.previousHash,
            entry.sender,
            entry.timestamp
        );
    }

    /**
     * @notice Paginated read for off-chain indexers and Admin dashboard.
     */
    function getLogs(uint256 _offset, uint256 _limit) external view returns (LogEntry[] memory items) {
        if (_offset >= logCounter || _limit == 0) {
            return new LogEntry[](0);
        }
        uint256 end = _offset + _limit;
        if (end > logCounter) {
            end = logCounter;
        }
        uint256 size = end - _offset;
        items = new LogEntry[](size);
        for (uint256 i = 0; i < size; i++) {
            items[i] = logs[_offset + i];
        }
    }

    function verifyHash(uint256 _logId, bytes32 _expectedHash) external view returns (bool) {
        if (_logId >= logCounter) return false;
        return logs[_logId].dataHash == _expectedHash;
    }

    function getLogCount() external view returns (uint256) {
        return logCounter;
    }
}
