import React, { useEffect, useState, useCallback } from 'react';
import moment from 'moment';
import { toast } from 'react-toastify';
import ReactPaginate from 'react-paginate';
import { getAllBlockchainLogLC } from '../../../services/blockchainService';
import { PAGINATION2 } from '../../../utils/constant';
import CommonUtils from '../../../utils/CommonUtils';
import FormSearch from '../../../component/Search/FormSearch';

const truncate = (val) => {
    if (!val) return 'N/A';
    const str = String(val);
    return str.length <= 18 ? str : `${str.slice(0, 10)}...${str.slice(-8)}`;
};

const ManageBlockchainLogLC = () => {
    const [logs, setLogs] = useState([]);
    const [count, setCount] = useState(0);
    const [numberPage, setNumberPage] = useState(0);
    const [keyword, setKeyword] = useState('');
    const [loading, setLoading] = useState(false);

    const fetchAllLogs = useCallback(async (searchKeyword = '', pageIndex = 0) => {
        setLoading(true);
        try {
            const res = await getAllBlockchainLogLC({
                limit: PAGINATION2.pagerow,
                offset: pageIndex * PAGINATION2.pagerow,
                keyword: searchKeyword,
            });
            if (Array.isArray(res)) {
                setLogs(res);
                setCount(Math.ceil(res.length / PAGINATION2.pagerow));
            } else if (res && res.errCode === 0) {
                const list = Array.isArray(res.data) ? res.data : [];
                setLogs(list);
                setCount(Math.ceil((res.count ?? list.length) / PAGINATION2.pagerow));
            } else {
                toast.error(res?.errMessage || 'Lỗi khi lấy dữ liệu từ Blockchain!');
                setLogs([]);
                setCount(0);
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAllLogs('', 0);
    }, [fetchAllLogs]);

    const handleChangePage = async (number) => {
        setNumberPage(number.selected);
        await fetchAllLogs(keyword, number.selected);
    };

    const handleSearch = (kw) => {
        setKeyword(kw);
        setNumberPage(0);
        fetchAllLogs(kw, 0);
    };

    const handleOnchangeSearch = (kw) => {
        if (kw === '') {
            setKeyword('');
            setNumberPage(0);
            fetchAllLogs('', 0);
        }
    };

    const handleExport = async () => {
        const res = await getAllBlockchainLogLC({ limit: 500, offset: 0, keyword });
        const exportRows = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
        if (exportRows.length > 0) {
            await CommonUtils.exportExcel(exportRows, 'OnChain Logs', 'BlockchainLogsOnChain');
            toast.success('Đã xuất file CSV thành công');
        } else {
            toast.info('Không có dữ liệu on-chain để xuất');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Danh sách bản ghi On-Chain (Smart Contract / Ganache)</h1>
            <div className="card mb-4">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <span>
                        <i className="fas fa-cubes me-2" />
                        Bản ghi bất biến trên Blockchain
                    </span>
                    <button
                        type="button"
                        onClick={handleExport}
                        className="btn btn-success btn-sm"
                    >
                        <i className="fa-solid fa-file-csv me-1" />
                        Xuất CSV
                    </button>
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
                                    <th>Hash</th>
                                    <th>Previous Hash</th>
                                    <th>Transaction Hash</th>
                                    <th>Sender / Address</th>
                                    <th>Thời gian</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan={9} className="text-center py-4">
                                            Đang truy vấn Smart Contract...
                                        </td>
                                    </tr>
                                ) : logs.length > 0 ? (
                                    logs.map((item, index) => (
                                        <tr key={item.id || item.onChainLogId || index}>
                                            <td>{numberPage * PAGINATION2.pagerow + index + 1}</td>
                                            <td>{item.tableName}</td>
                                            <td>{item.recordId}</td>
                                            <td>{item.action}</td>
                                            <td title={item.hash || item.dataHash || ''}>
                                                <code className="small">{truncate(item.hash || item.dataHash)}</code>
                                            </td>
                                            <td title={item.previousHash || ''}>
                                                <code className="small">{truncate(item.previousHash)}</code>
                                            </td>
                                            <td title={item.transactionHash || item.txHash || ''}>
                                                <code className="small">
                                                    {truncate(item.transactionHash || item.txHash)}
                                                </code>
                                            </td>
                                            <td title={item.senderAddress || item.address || item.sender || ''}>
                                                <code className="small">
                                                    {truncate(item.senderAddress || item.address || item.sender)}
                                                </code>
                                            </td>
                                            <td className="small">
                                                {item.timestamp
                                                    ? (/^\d+$/.test(String(item.timestamp))
                                                        ? moment.unix(Number(item.timestamp))
                                                        : moment(item.timestamp)
                                                    ).format('DD/MM/YYYY HH:mm:ss')
                                                    : '—'}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={9} className="text-center text-muted py-4">
                                            Chưa có bản ghi nào được đồng bộ lên Blockchain.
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
        </div>
    );
};

export default ManageBlockchainLogLC;
