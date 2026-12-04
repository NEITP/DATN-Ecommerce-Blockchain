import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import ReactPaginate from 'react-paginate';
import { getAllTypeVoucher, deleteTypeVoucherService } from '../../../services/userService';
import { PAGINATION } from '../../../utils/constant';
import CommonUtils from '../../../utils/CommonUtils';

const ManageTypeVoucher = () => {
    const [dataTypeVoucher, setDataTypeVoucher] = useState([]);
    const [count, setCount] = useState(0);
    const [numberPage, setNumberPage] = useState(0);

    const fetchData = useCallback(async (page = 0) => {
        const res = await getAllTypeVoucher({
            limit: PAGINATION.pagerow,
            offset: page * PAGINATION.pagerow,
        });
        if (res && res.errCode === 0) {
            setDataTypeVoucher(res.data || []);
            setCount(Math.ceil((res.count || 0) / PAGINATION.pagerow));
        }
    }, []);

    useEffect(() => {
        fetchData(0);
    }, [fetchData]);

    const handleDelete = async (id) => {
        if (!window.confirm('Bạn có chắc muốn xóa loại voucher này?')) return;
        const res = await deleteTypeVoucherService({ data: { id } });
        if (res && res.errCode === 0) {
            toast.success('Xóa loại voucher thành công');
            fetchData(numberPage);
        } else {
            toast.error(res?.errMessage || 'Xóa thất bại');
        }
    };

    const handleExport = async () => {
        const res = await getAllTypeVoucher({ limit: '', offset: '' });
        if (res && res.errCode === 0) {
            await CommonUtils.exportExcel(res.data, 'Danh sach loai voucher', 'ListTypeVoucher');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Quản lý loại voucher</h1>
            <div className="card mb-4">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <span><i className="fas fa-table me-1" /> Danh sách loại voucher</span>
                    <div className="d-flex gap-2">
                        <Link to="/admin/add-typevoucher" className="btn btn-sm btn-primary">Thêm loại voucher</Link>
                        <button type="button" className="btn btn-sm btn-success" onClick={handleExport}>Xuất CSV/Excel</button>
                    </div>
                </div>
                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-bordered table-hover" width="100%" cellSpacing="0">
                            <thead className="table-light">
                                <tr>
                                    <th>STT</th>
                                    <th>Loại voucher</th>
                                    <th>Giá trị giảm</th>
                                    <th>Đơn tối thiểu</th>
                                    <th>Giảm tối đa</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dataTypeVoucher.map((item, idx) => (
                                    <tr key={item.id}>
                                        <td>{numberPage * PAGINATION.pagerow + idx + 1}</td>
                                        <td>{item.typeVoucherData?.value || item.typeVoucher}</td>
                                        <td>
                                            {item.typeVoucher === 'percent'
                                                ? `${item.value}%`
                                                : CommonUtils.formatter.format(Number(item.value) || 0)}
                                        </td>
                                        <td>{CommonUtils.formatter.format(Number(item.minValue) || 0)}</td>
                                        <td>{CommonUtils.formatter.format(Number(item.maxValue) || 0)}</td>
                                        <td>
                                            <Link to={`/admin/edit-typevoucher/${item.id}`} className="btn btn-sm btn-outline-primary me-2">Sửa</Link>
                                            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(item.id)}>Xóa</button>
                                        </td>
                                    </tr>
                                ))}
                                {dataTypeVoucher.length === 0 && (
                                    <tr><td colSpan={6} className="text-center text-muted">Không có dữ liệu.</td></tr>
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

export default ManageTypeVoucher;
