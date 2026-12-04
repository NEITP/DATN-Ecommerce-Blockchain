import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import ReactPaginate from 'react-paginate';
import moment from 'moment';
import { getAllOrder } from '../../../services/userService';
import { useFetchAllcode } from '../../customize/fetch';
import { PAGINATION } from '../../../utils/constant';
import CommonUtils from '../../../utils/CommonUtils';

const ManageOrder = () => {
    const [dataOrder, setDataOrder] = useState([]);
    const [count, setCount] = useState(0);
    const [numberPage, setNumberPage] = useState(0);
    const [statusId, setStatusId] = useState('ALL');
    const { data: dataStatusOrder } = useFetchAllcode('STATUS-ORDER');

    const loadOrderData = useCallback(async (status = 'ALL', page = 0) => {
        const res = await getAllOrder({
            statusId: status,
            limit: PAGINATION.pagerow,
            offset: page * PAGINATION.pagerow,
        });
        if (res && res.errCode === 0) {
            setDataOrder(res.data || []);
            setCount(Math.ceil((res.count || 0) / PAGINATION.pagerow));
        }
    }, []);

    useEffect(() => {
        loadOrderData('ALL', 0);
    }, [loadOrderData]);

    const handleStatusFilter = (nextStatus) => {
        setStatusId(nextStatus);
        setNumberPage(0);
        loadOrderData(nextStatus, 0);
    };

    const handleExport = async () => {
        const res = await getAllOrder({ statusId, limit: '', offset: '' });
        if (res && res.errCode === 0) {
            await CommonUtils.exportExcel(res.data, 'Danh sach don hang', 'ListOrder');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Quản lý đơn hàng</h1>
            <div className="card mb-4">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <span><i className="fas fa-table me-1" /> Danh sách đơn đặt hàng</span>
                    <button type="button" className="btn btn-sm btn-success" onClick={handleExport}>
                        Xuất CSV/Excel <i className="fa-solid fa-file-excel ms-1" />
                    </button>
                </div>
                <div className="card-body">
                    <div className="row mb-3">
                        <div className="col-md-4">
                            <select
                                className="form-select"
                                value={statusId}
                                onChange={(e) => handleStatusFilter(e.target.value)}
                            >
                                <option value="ALL">Tất cả trạng thái</option>
                                {dataStatusOrder.map((st) => (
                                    <option key={st.code} value={st.code}>{st.value}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="table-responsive">
                        <table className="table table-bordered table-hover" width="100%" cellSpacing="0">
                            <thead className="table-light">
                                <tr>
                                    <th>Mã đơn</th>
                                    <th>Số điện thoại</th>
                                    <th>Email</th>
                                    <th>Ngày đặt</th>
                                    <th>Loại ship</th>
                                    <th>Thanh toán</th>
                                    <th>Tổng tiền</th>
                                    <th>Trạng thái</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dataOrder.map((item) => {
                                    const isOnline = Boolean(item.isPaymentOnline || item.isPaymentOnlien);
                                    return (
                                        <tr key={item.id}>
                                            <td>#{item.id}</td>
                                            <td>{item.userData?.phonenumber || item.addressUser?.shipPhonenumber || '-'}</td>
                                            <td>{item.userData?.email || item.addressUser?.shipEmail || '-'}</td>
                                            <td>{moment(item.createdAt).format('DD/MM/YYYY HH:mm')}</td>
                                            <td>{item.typeShipData?.type || '-'}</td>
                                            <td>
                                                <span className={`badge ${isOnline ? 'bg-success' : 'bg-secondary'}`}>
                                                    {item.paymentMethod || (isOnline ? 'Online' : 'COD')}
                                                </span>
                                            </td>
                                            <td>
                                                {item.totalPrice != null
                                                    ? CommonUtils.formatter.format(Number(item.totalPrice))
                                                    : '-'}
                                            </td>
                                            <td>{item.statusOrderData?.value || item.statusId}</td>
                                            <td>
                                                <Link to={`/admin/order-detail/${item.id}`} className="btn btn-sm btn-outline-primary">
                                                    Xem chi tiết
                                                </Link>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {dataOrder.length === 0 && (
                                    <tr><td colSpan={9} className="text-center text-muted">Không có đơn hàng nào.</td></tr>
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
                                loadOrderData(statusId, n.selected);
                            }}
                        />
                    )}
                </div>
            </div>
        </div>
    );
};

export default ManageOrder;
