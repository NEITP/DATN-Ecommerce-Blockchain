import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import ReactPaginate from 'react-paginate';
import moment from 'moment';
import { getAllVoucher, deleteVoucherService } from '../../../services/userService';
import { PAGINATION } from '../../../utils/constant';
import CommonUtils from '../../../utils/CommonUtils';

const ManageVoucher = () => {
    const [dataVoucher, setDataVoucher] = useState([]);
    const [count, setCount] = useState(0);
    const [numberPage, setNumberPage] = useState(0);

    const fetchData = useCallback(async (page = 0) => {
        const res = await getAllVoucher({
            limit: PAGINATION.pagerow,
            offset: page * PAGINATION.pagerow,
        });
        if (res && res.errCode === 0) {
            setDataVoucher(res.data || []);
            setCount(Math.ceil((res.count || 0) / PAGINATION.pagerow));
        }
    }, []);

    useEffect(() => {
        fetchData(0);
    }, [fetchData]);

    const handleDelete = async (id) => {
        if (!window.confirm('Bạn có chắc muốn xóa mã voucher này?')) return;
        const res = await deleteVoucherService({ data: { id } });
        if (res && res.errCode === 0) {
            toast.success('Xóa mã voucher thành công');
            fetchData(numberPage);
        } else {
            toast.error(res?.errMessage || 'Xóa thất bại');
        }
    };

    const handleExport = async () => {
        const res = await getAllVoucher({ limit: '', offset: '' });
        if (res && res.errCode === 0) {
            await CommonUtils.exportExcel(res.data, 'Danh sach voucher', 'ListVoucher');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Quản lý mã voucher</h1>
            <div className="card mb-4">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <span><i className="fas fa-table me-1" /> Danh sách mã voucher</span>
                    <div className="d-flex gap-2">
                        <Link to="/admin/add-voucher" className="btn btn-sm btn-primary">Thêm mã voucher</Link>
                        <button type="button" className="btn btn-sm btn-success" onClick={handleExport}>Xuất CSV/Excel</button>
                    </div>
                </div>
                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-bordered table-hover" width="100%" cellSpacing="0">
                            <thead className="table-light">
                                <tr>
                                    <th>STT</th>
                                    <th>Mã voucher</th>
                                    <th>Loại voucher</th>
                                    <th>Số lượng</th>
                                    <th>Đã sử dụng</th>
                                    <th>Ngày bắt đầu</th>
                                    <th>Ngày kết thúc</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dataVoucher.map((item, idx) => {
                                    const tv = item.typeVoucherOfVoucherData;
                                    const label = tv
                                        ? `${tv.typeVoucher === 'percent' ? `${tv.value}%` : CommonUtils.formatter.format(tv.value)} (tối đa ${CommonUtils.formatter.format(tv.maxValue || 0)})`
                                        : '-';
                                    return (
                                        <tr key={item.id}>
                                            <td>{numberPage * PAGINATION.pagerow + idx + 1}</td>
                                            <td><code>{item.codeVoucher}</code></td>
                                            <td>{label}</td>
                                            <td>{item.amount}</td>
                                            <td>{item.usedAmount || 0}</td>
                                            <td>{item.fromDate ? moment.unix(+item.fromDate / 1000).format('DD/MM/YYYY') : '-'}</td>
                                            <td>{item.toDate ? moment.unix(+item.toDate / 1000).format('DD/MM/YYYY') : '-'}</td>
                                            <td>
                                                <Link to={`/admin/edit-voucher/${item.id}`} className="btn btn-sm btn-outline-primary me-2">Sửa</Link>
                                                <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(item.id)}>Xóa</button>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {dataVoucher.length === 0 && (
                                    <tr><td colSpan={8} className="text-center text-muted">Không có dữ liệu.</td></tr>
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

export default ManageVoucher;
