import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import moment from 'moment';
import { getStatisticProfit } from '../../../services/userService';
import CommonUtils from '../../../utils/CommonUtils';

const Profit = () => {
    const [dataOrder, setDataOrder] = useState([]);
    const [sumProfit, setSumProfit] = useState(0);
    const [type, setType] = useState('month');
    const [dateRange, setDateRange] = useState([null, null]);
    const [startDate, endDate] = dateRange;
    const [month, setMonth] = useState(new Date());
    const [year, setYear] = useState(new Date());

    const handleFilter = async () => {
        const oneDate = type === 'day' ? startDate : type === 'month' ? month : year;
        const twoDate = type === 'day' ? endDate : '';
        const res = await getStatisticProfit({ oneDate: oneDate || '', twoDate: twoDate || '', type });
        if (res && res.errCode === 0) {
            const rows = res.data || [];
            setDataOrder(rows);
            const total = rows.reduce((acc, r) => acc + (Number(r.profitPrice) || 0), 0);
            setSumProfit(total);
        }
    };

    const handleExport = () => {
        const rows = dataOrder.map((r) => ({
            orderId: r.id,
            createdAt: moment(r.createdAt).format('DD/MM/YYYY HH:mm'),
            revenue: Number(r.totalpriceProduct) || 0,
            importCost: Number(r.importPrice) || 0,
            profit: Number(r.profitPrice) || 0,
        }));
        CommonUtils.exportExcel(rows, 'Thong ke loi nhuan', 'Profit');
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Thống kê lợi nhuận</h1>
            <div className="card mb-4">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <span><i className="fas fa-table me-1" /> Báo cáo doanh thu - giá vốn - lợi nhuận</span>
                    <button type="button" className="btn btn-sm btn-success" onClick={handleExport}>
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
                            <div className="fw-bold text-primary fs-5">
                                Tổng lợi nhuận: {CommonUtils.formatter.format(sumProfit)}
                            </div>
                        </div>
                    </div>

                    <div className="table-responsive">
                        <table className="table table-bordered table-hover" width="100%" cellSpacing="0">
                            <thead className="table-light">
                                <tr>
                                    <th>Mã đơn</th>
                                    <th>Ngày đặt</th>
                                    <th>Doanh thu</th>
                                    <th>Giá vốn nhập</th>
                                    <th>Lợi nhuận</th>
                                    <th>Trạng thái</th>
                                    <th>Chi tiết</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dataOrder.map((item) => (
                                    <tr key={item.id}>
                                        <td>#{item.id}</td>
                                        <td>{moment(item.createdAt).format('DD/MM/YYYY HH:mm')}</td>
                                        <td>{CommonUtils.formatter.format(Number(item.totalpriceProduct) || 0)}</td>
                                        <td>{CommonUtils.formatter.format(Number(item.importPrice) || 0)}</td>
                                        <td className={(Number(item.profitPrice) || 0) >= 0 ? 'text-success fw-bold' : 'text-danger fw-bold'}>
                                            {CommonUtils.formatter.format(Number(item.profitPrice) || 0)}
                                        </td>
                                        <td>{item.statusOrderData?.value || item.statusId}</td>
                                        <td>
                                            <Link to={`/admin/order-detail/${item.id}`} className="btn btn-sm btn-outline-primary">
                                                Xem
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                                {dataOrder.length === 0 && (
                                    <tr><td colSpan={7} className="text-center text-muted">Chọn mốc thời gian và nhấn Lọc kết quả.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Profit;
