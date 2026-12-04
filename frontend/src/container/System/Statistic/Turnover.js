import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import moment from 'moment';
import { getStatisticOverturn } from '../../../services/userService';
import CommonUtils from '../../../utils/CommonUtils';

const Turnover = () => {
    const [dataOrder, setDataOrder] = useState([]);
    const [dataExport, setDataExport] = useState([]);
    const [sumPrice, setSumPrice] = useState(0);
    const [type, setType] = useState('month');
    const [dateRange, setDateRange] = useState([null, null]);
    const [startDate, endDate] = dateRange;
    const [month, setMonth] = useState(new Date());
    const [year, setYear] = useState(new Date());

    const handleFilter = async () => {
        const oneDate = type === 'day' ? startDate : type === 'month' ? month : year;
        const twoDate = type === 'day' ? endDate : '';
        const res = await getStatisticOverturn({ oneDate: oneDate || '', twoDate: twoDate || '', type });
        if (res && res.errCode === 0) {
            const rows = res.data || [];
            setDataOrder(rows);
            const total = rows.reduce((acc, r) => acc + (Number(r.totalpriceProduct) || 0), 0);
            setSumPrice(total);
            setDataExport(
                rows.map((r) => ({
                    id: r.id,
                    createdAt: moment(r.createdAt).format('DD/MM/YYYY HH:mm'),
                    typeShip: r.typeShipData?.type || '',
                    voucherCode: r.voucherData?.codeVoucher || '',
                    totalPrice: Number(r.totalpriceProduct) || 0,
                    status: r.statusOrderData?.value || r.statusId,
                }))
            );
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Thống kê doanh thu</h1>
            <div className="card mb-4">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <span><i className="fas fa-table me-1" /> Báo cáo doanh thu đơn hàng hoàn thành</span>
                    <button
                        type="button"
                        className="btn btn-sm btn-success"
                        onClick={() => CommonUtils.exportExcel(dataExport, 'Thong ke doanh thu', 'Turnover')}
                    >
                        Xuất CSV/Excel
                    </button>
                </div>
                <div className="card-body">
                    <div className="row g-2 align-items-end mb-4">
                        <div className="col-md-3">
                            <label className="form-label">Loại thống kê</label>
                            <select className="form-select" value={type} onChange={(e) => setType(e.target.value)}>
                                <option value="day">Khoảng ngày</option>
                                <option value="month">Theo tháng</option>
                                <option value="year">Theo năm</option>
                            </select>
                        </div>
                        <div className="col-md-4">
                            <label className="form-label">Chọn thời gian</label>
                            {type === 'day' && (
                                <DatePicker
                                    selectsRange
                                    startDate={startDate}
                                    endDate={endDate}
                                    onChange={(u) => setDateRange(u)}
                                    dateFormat="dd/MM/yyyy"
                                    className="form-control"
                                    placeholderText="Từ ngày - Đến ngày"
                                />
                            )}
                            {type === 'month' && (
                                <DatePicker
                                    selected={month}
                                    onChange={(d) => d && setMonth(d)}
                                    showMonthYearPicker
                                    dateFormat="MM/yyyy"
                                    className="form-control"
                                />
                            )}
                            {type === 'year' && (
                                <DatePicker
                                    selected={year}
                                    onChange={(d) => d && setYear(d)}
                                    showYearPicker
                                    dateFormat="yyyy"
                                    className="form-control"
                                />
                            )}
                        </div>
                        <div className="col-md-2">
                            <button type="button" className="btn btn-primary w-100" onClick={handleFilter}>
                                Lọc kết quả
                            </button>
                        </div>
                        <div className="col-md-3 text-md-end">
                            <div className="fw-bold text-success fs-5">
                                Tổng doanh thu: {CommonUtils.formatter.format(sumPrice)}
                            </div>
                        </div>
                    </div>

                    <div className="table-responsive">
                        <table className="table table-bordered table-hover" width="100%" cellSpacing="0">
                            <thead className="table-light">
                                <tr>
                                    <th>Mã đơn</th>
                                    <th>Ngày đặt</th>
                                    <th>Ngày cập nhật</th>
                                    <th>Loại ship</th>
                                    <th>Voucher</th>
                                    <th>Hình thức</th>
                                    <th>Tổng tiền</th>
                                    <th>Trạng thái</th>
                                    <th>Chi tiết</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dataOrder.map((item) => (
                                    <tr key={item.id}>
                                        <td>#{item.id}</td>
                                        <td>{moment(item.createdAt).format('DD/MM/YYYY HH:mm')}</td>
                                        <td>{moment(item.updatedAt).format('DD/MM/YYYY HH:mm')}</td>
                                        <td>{item.typeShipData?.type || '-'}</td>
                                        <td>{item.voucherData?.codeVoucher || '-'}</td>
                                        <td>{item.paymentMethod || (item.isPaymentOnline ? 'Online' : 'COD')}</td>
                                        <td>{CommonUtils.formatter.format(Number(item.totalpriceProduct) || 0)}</td>
                                        <td>{item.statusOrderData?.value || item.statusId}</td>
                                        <td>
                                            <Link to={`/admin/order-detail/${item.id}`} className="btn btn-sm btn-outline-primary">
                                                Xem
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                                {dataOrder.length === 0 && (
                                    <tr><td colSpan={9} className="text-center text-muted">Chọn mốc thời gian và nhấn Lọc kết quả.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Turnover;
