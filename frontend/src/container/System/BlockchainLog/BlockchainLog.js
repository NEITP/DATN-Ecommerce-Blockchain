import React, { useEffect, useState } from 'react';
import AuditDashboard from './AuditDashboard';
import moment from 'moment';
import { toast } from 'react-toastify';
import ReactPaginate from 'react-paginate';
import {
    getAllBlockchainLog,
    syncBlockchainLogsService,
    verifyBlockchainLogService,
} from '../../../services/blockchainService';
import { PAGINATION } from '../../../utils/constant';
import CommonUtils from '../../../utils/CommonUtils';
import FormSearch from '../../../component/Search/FormSearch';
import { Modal, ModalBody, ModalFooter, Button } from '../../../components/common/ModalDialog';

const truncateHash = (val) => {
    if (!val) return '—';
    const str = String(val);
    if (str.length <= 18) return str;
    return `${str.slice(0, 10)}...${str.slice(-8)}`;
};

const renderStatusBadge = (status) => {
    const normalized = String(status || 'PENDING').toUpperCase();
    if (normalized === 'SYNCED') {
        return <span className="badge bg-success">SYNCED</span>;
    }
    if (normalized === 'FAILED') {
        return <span className="badge bg-danger">FAILED</span>;
    }
    return <span className="badge bg-warning text-dark">PENDING</span>;
};

const ManageBlockchainLog = () => {
    const [logs, setLogs] = useState([]);
    const [count, setCount] = useState(0);
    const [numberPage, setNumberPage] = useState(0);
    const [keyword, setKeyword] = useState('');
    const [syncing, setSyncing] = useState(false);
    const [verifyingId, setVerifyingId] = useState(null);
    const [verifyResult, setVerifyResult] = useState(null);

    const [refresh, setRefresh] = useState(0);
    useEffect(() => {
        let stopped = false;
        let timer;
        const load = async () => {
            if (!document.hidden) {
                const res = await getAllBlockchainLog({
                    limit: PAGINATION.pagerow, offset: numberPage * PAGINATION.pagerow, keyword,
                });
                if (stopped) return;
                if (Array.isArray(res.data)) {
                    setLogs(res.data);
                    setCount(Math.ceil((res.count || res.data.length) / PAGINATION.pagerow));
                }
            }
            if (!stopped) timer = setTimeout(load, 5000);
        };
        load();
        return () => { stopped = true; clearTimeout(timer); };
    }, [keyword, numberPage, refresh]);

    const handleChangePage = number => setNumberPage(number.selected);
    const handleSearch = kw => { setKeyword(kw); setNumberPage(0); };
    const handleOnchangeSearch = kw => { if (!kw) handleSearch(''); };

    const handleSyncNow = async () => {
        setSyncing(true);
        try {
            const res = await syncBlockchainLogsService();
            if (res && res.errCode === 0) {
                const { skipped, failed, synced, alreadyOnChain } = res.data;
                if (skipped) toast.info('Chưa đồng bộ. ' + res.errMessage);
                else if (failed) toast.warning('Đồng bộ lỗi ' + failed + ' bản ghi');
                else toast.success('Đã đồng bộ ' + synced + ' bản ghi. Đã có trên chuỗi ' + alreadyOnChain);
                setRefresh(n => n + 1);
            } else {
                toast.error(res?.errMessage || 'Đồng bộ Blockchain thất bại');
            }
        } finally {
            setSyncing(false);
        }
    };

    const handleVerifyLog = async (logId) => {
        setVerifyingId(logId);
        try {
            const res = await verifyBlockchainLogService(logId);
            if (res && res.errCode === 0) {
                setVerifyResult({ logId, ...res.data, rawMessage: res.errMessage });
            } else {
                toast.error(res?.errMessage || 'Không thể kiểm tra toàn vẹn bản ghi');
            }
        } finally {
            setVerifyingId(null);
        }
    };

    const handleExport = async () => {
        const res = await getAllBlockchainLog({ limit: '', offset: '', keyword });
        if (res && Array.isArray(res.data)) {
            await CommonUtils.exportExcel(res.data, 'Blockchain Logs', 'BlockchainLogsDB');
            toast.success('Đã xuất file CSV thành công');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Nhật ký blockchain</h1>
            <AuditDashboard refresh={refresh} onVerify={handleVerifyLog} />
            <div className="card mb-4">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <span>
                        <i className="fas fa-link me-2" />
                        Danh sách bản ghi Audit Log &amp; trạng thái đồng bộ Blockchain
                    </span>
                    <div className="d-flex gap-2">
                        <button
                            type="button"
                            disabled={syncing}
                            onClick={handleSyncNow}
                            className="btn btn-primary btn-sm"
                        >
                            <i className={`fas fa-sync-alt me-1 ${syncing ? 'fa-spin' : ''}`} />
                            {syncing ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}
                        </button>
                        <button
                            type="button"
                            onClick={handleExport}
                            className="btn btn-success btn-sm"
                        >
                            <i className="fa-solid fa-file-csv me-1" />
                            Xuất CSV
                        </button>
                    </div>
                </div>
                <div className="card-body">
                    <div className="row mb-3">
                        <div className="col-md-4">
                            <FormSearch
                                title="tên bảng"
                                handleOnchange={handleOnchangeSearch}
                                handleSearch={handleSearch}
                            />
                        </div>
                    </div>
                    <div className="table-responsive">
                        <table className="table table-bordered table-hover align-middle" width="100%" cellSpacing="0">
                            <thead className="table-light">
                                <tr>
                                    <th>STT</th>
                                    <th>Bảng</th>
                                    <th>Record ID</th>
                                    <th>Hành động</th>
                                    <th>Trạng thái</th>
                                    <th>Hash</th>
                                    <th>Previous Hash</th>
                                    <th>Tx Hash</th>
                                    <th>Thời gian</th>
                                    <th>Kiểm toán</th>
                                </tr>
                            </thead>
                            <tbody>
                                {logs.length > 0 ? (
                                    logs.map((item, index) => (
                                        <tr key={item.id || index}>
                                            <td>{numberPage * PAGINATION.pagerow + index + 1}</td>
                                            <td>
                                                <span className="fw-semibold">{item.tableName}</span>
                                            </td>
                                            <td>{item.recordId}</td>
                                            <td>{item.action}</td>
                                            <td>{renderStatusBadge(item.syncStatus)}</td>
                                            <td title={item.hash || ''}>
                                                <code className="small">{truncateHash(item.hash)}</code>
                                            </td>
                                            <td title={item.previousHash || ''}>
                                                <code className="small">{truncateHash(item.previousHash)}</code>
                                            </td>
                                            <td title={item.txHash || ''}>
                                                <code className="small">{truncateHash(item.txHash)}</code>
                                            </td>
                                            <td className="small">
                                                {item.createdAt
                                                    ? moment(item.createdAt).format('DD/MM/YYYY HH:mm:ss')
                                                    : '—'}
                                            </td>
                                            <td>
                                                <button
                                                    type="button"
                                                    disabled={verifyingId === item.id}
                                                    onClick={() => handleVerifyLog(item.id)}
                                                    className="btn btn-outline-info btn-sm text-nowrap"
                                                >
                                                    <i className="fas fa-shield-alt me-1" />
                                                    {verifyingId === item.id ? 'Đang kiểm tra...' : 'Kiểm tra toàn vẹn'}
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={10} className="text-center text-muted py-4">
                                            Chưa có bản ghi audit log nào.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {count > 1 && (
                <ReactPaginate
                    previousLabel="Quay lại"
                    nextLabel="Tiếp"
                    breakLabel="..."
                    pageCount={count}
                    forcePage={numberPage}
                    marginPagesDisplayed={3}
                    containerClassName="pagination justify-content-center"
                    pageClassName="page-item"
                    pageLinkClassName="page-link"
                    previousClassName="page-item"
                    previousLinkClassName="page-link"
                    nextClassName="page-item"
                    nextLinkClassName="page-link"
                    breakLinkClassName="page-link"
                    breakClassName="page-item"
                    activeClassName="active"
                    onPageChange={handleChangePage}
                />
            )}

            <Modal
                isOpen={Boolean(verifyResult)}
                toggle={() => setVerifyResult(null)}
                size="lg"
                centered
            >
                <div className="modal-header">
                    <h5 className="modal-title">
                        Kết quả kiểm tra toàn vẹn Log #{verifyResult?.logId}
                    </h5>
                    <button
                        type="button"
                        className="btn btn-time"
                        onClick={() => setVerifyResult(null)}
                    >
                        &times;
                    </button>
                </div>
                <ModalBody>
                    {verifyResult && (
                        <div>
                            <div className={'alert ' + (verifyResult.verified ? 'alert-success' :
                                verifyResult.verdict === 'MISMATCH' ? 'alert-danger' : 'alert-warning')}>
                                <strong>{verifyResult.verified ? 'Đã xác minh cả ba lớp, bao gồm hợp đồng trên chuỗi.'
                                    : verifyResult.verdict === 'MISMATCH' ? 'Phát hiện dữ liệu không khớp.'
                                        : 'Chưa đủ bằng chứng để xác nhận trên chuỗi.'}</strong>
                            </div>
                            <table className="table table-sm table-bordered mb-0">
                                <tbody>
                                    <tr>
                                        <th style={{ width: '32%' }}>Trạng thái đồng bộ</th>
                                        <td>{renderStatusBadge(verifyResult.syncStatus)}</td>
                                    </tr>
                                    <tr>
                                        <th>Nội dung bản ghi</th>
                                        <td>{verifyResult.dbHashMatch ? 'Khớp' : 'Sai lệch'}</td>
                                    </tr>
                                    <tr>
                                        <th>Liên kết với bản ghi trước</th>
                                        <td>{verifyResult.chainLinkValid ? 'Khớp' : 'Sai lệch'}</td>
                                    </tr>
                                    <tr>
                                        <th>Hash lưu trong CSDL</th>
                                        <td className="text-break">
                                            <code>{verifyResult.storedHash || verifyResult.hash || '—'}</code>
                                        </td>
                                    </tr>
                                    {verifyResult.recomputedHash && (
                                        <tr>
                                            <th>Hash tính lại</th>
                                            <td className="text-break">
                                                <code>{verifyResult.recomputedHash}</code>
                                            </td>
                                        </tr>
                                    )}
                                    <tr>
                                        <th>Khớp Smart Contract (On-Chain)</th>
                                        <td>
                                            {verifyResult.onChainVerified === true ? (
                                                <span className="badge bg-success">Đã xác thực On-Chain</span>
                                            ) : verifyResult.onChainVerified === false && verifyResult.syncStatus === 'SYNCED' ? (
                                                <span className="badge bg-danger">Không khớp On-Chain</span>
                                            ) : (
                                                <span className="badge bg-secondary">Chưa đồng bộ / Không kết nối RPC</span>
                                            )}
                                        </td>
                                    </tr>
                                    {verifyResult.txHash && (
                                        <tr>
                                            <th>Transaction Hash</th>
                                            <td className="text-break">
                                                <code>{verifyResult.txHash}</code>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </ModalBody>
                <ModalFooter>
                    <Button color="primary" onClick={() => setVerifyResult(null)}>
                        Đóng
                    </Button>
                </ModalFooter>
            </Modal>
        </div>
    );
};

export default ManageBlockchainLog;
