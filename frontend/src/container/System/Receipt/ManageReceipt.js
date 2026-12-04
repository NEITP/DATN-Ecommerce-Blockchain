import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import ReactPaginate from 'react-paginate';
import moment from 'moment';
import { getAllReceipt } from '../../../services/userService';
import { PAGINATION } from '../../../utils/constant';
import CommonUtils from '../../../utils/CommonUtils';

const ManageReceipt = () => {
    const [dataReceipt, setDataReceipt] = useState([]);
    const [count, setCount] = useState(0);
    const [numberPage, setNumberPage] = useState(0);

    const fetchData = useCallback(async (page = 0) => {
        const res = await getAllReceipt({
            limit: PAGINATION.pagerow,
            offset: page * PAGINATION.pagerow,
        });
        if (res && res.errCode === 0) {
            setDataReceipt(res.data || []);
            setCount(Math.ceil((res.count || 0) / PAGINATION.pagerow));
        }
    }, []);

    useEffect(() => {
        fetchData(0);
    }, [fetchData]);

    const handleExport = async () => {
        const res = await getAllReceipt({ limit: '', offset: '' });
        if (res && res.errCode === 0) {
            await CommonUtils.exportExcel(res.data, 'Danh sach nhap hang', 'ListReceipt');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Quản lý nhập hàng</h1>
            <div className="card mb-4">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <span><i className="fas fa-table me-1" /> Danh sách phiếu nhập hàng</span>
                    <div className="d-flex gap-2">
                        <Link to="/admin/add-receipt" className="btn btn-sm btn-primary">Tạo phiếu nhập</Link>
                        <button type="button" className="btn btn-sm btn-success" onClick={handleExport}>Xuất CSV/Excel</button>
                    </div>
                </div>
                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-bordered table-hover" width="100%" cellSpacing="0">
                            <thead className="table-light">
                                <tr>
                                    <th>STT</th>
                                    <th>Ngày nhập hàng</th>
                                    <th>Tên nhà cung cấp</th>
                                    <th>Số điện thoại NCC</th>
                                    <th>Nhân viên nhập</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dataReceipt.map((item, idx) => (
                                    <tr key={item.id}>
                                        <td>{numberPage * PAGINATION.pagerow + idx + 1}</td>
                                        <td>{moment(item.createdAt).format('DD/MM/YYYY HH:mm')}</td>
                                        <td>{item.supplierData?.name || '-'}</td>
                                        <td>{item.supplierData?.phonenumber || '-'}</td>
                                        <td>{item.userData ? `${item.userData.firstName || ''} ${item.userData.lastName || ''}`.trim() : '-'}</td>
                                        <td>
                                            <Link to={`/admin/detail-receipt/${item.id}`} className="btn btn-sm btn-outline-primary">
                                                Chi tiết
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                                {dataReceipt.length === 0 && (
                                    <tr><td colSpan={6} className="text-center text-muted">Chưa có phiếu nhập nào.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    {count > 1 && (
                        <ReactPaginate
                            previousLabel="Quay lại"
                            nextLabel="Tiếp"
                            breakLabel="..."
                            pageCount={count}
                            forcePage={numberPage}
                            containerClassName="pagination justify-content-center"
                            pageClassName="page-item"
                            pageLinkClassName="page-link"
                            previousClassName="page-item"
                            previousLinkClassName="page-link"
                            nextClassName="page-item"
                            nextLinkClassName="page-link"
                            activeClassName="active"
                            onPageChange={(n) => {
                                setNumberPage(n.selected);
                                fetchData(n.selected);
                            }}
                        />
                    )}
                </div>
            </div>
        </div>
    );
};

export default ManageReceipt;
