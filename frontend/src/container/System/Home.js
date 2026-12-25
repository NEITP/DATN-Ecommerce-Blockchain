import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler,
} from 'chart.js';
import { Line, Bar, Pie } from 'react-chartjs-2';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import moment from 'moment';
import { safeParseUser } from '../../utils/CommonUtils';
import { USER_ROLE } from '../../utils/constant';
import {
    getCountCardStatistic,
    getCountStatusOrder,
    getStatisticByMonth,
    getStatisticByDay,
} from '../../services/userService';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

const Home = () => {
    const [countCard, setCountCard] = useState(null);
    const [countStatusOrder, setCountStatusOrder] = useState({});
    const [statisticOrderByMonth, setStatisticOrderByMonth] = useState({});
    const [statisticOrderByDay, setStatisticOrderByDay] = useState({});
    const [type, setType] = useState('month');
    const [month, setMonth] = useState(new Date());
    const [year, setYear] = useState(new Date());
    const [dateRange, setDateRange] = useState([null, null]);
    const [startDate, endDate] = dateRange;

    const loadStatusOrder = async (filterType, oneDate, twoDate) => {
        const res = await getCountStatusOrder({
            oneDate: oneDate || '',
            twoDate: twoDate || '',
            type: filterType,
        });
        if (res && res.errCode === 0) {
            setCountStatusOrder(res.data || {});
        }
    };

    const loadStatisticByMonth = async (selectedYear) => {
        const res = await getStatisticByMonth(selectedYear);
        if (res && res.errCode === 0) {
            setStatisticOrderByMonth(res.data || {});
        }
    };

    const loadStatisticByDay = async (selectedYear, selectedMonth) => {
        const res = await getStatisticByDay({ year: selectedYear, month: selectedMonth });
        if (res && res.errCode === 0) {
            setStatisticOrderByDay(res.data || {});
        }
    };

    useEffect(() => {
        const init = async () => {
            const cardRes = await getCountCardStatistic();
            if (cardRes && cardRes.errCode === 0) {
                setCountCard(cardRes.data || {});
            }
            const now = new Date();
            await Promise.all([
                loadStatusOrder('month', now, ''),
                loadStatisticByMonth(now.getFullYear()),
                loadStatisticByDay(now.getFullYear(), now.getMonth() + 1),
            ]);
        };
        init();
    }, []);

    const handleFilterStatusOrder = () => {
        if (type === 'day') {
            loadStatusOrder('day', startDate, endDate);
        } else if (type === 'month') {
            loadStatusOrder('month', month, '');
        } else {
            loadStatusOrder('year', year, '');
        }
    };

    const pieData = {
        labels: countStatusOrder.arrayLable || [],
        datasets: [
            {
                label: 'Đơn hàng',
                data: countStatusOrder.arrayValue || [],
                backgroundColor: ['#154838', '#278568', '#e59a59', '#ad4f39', '#7b8166', '#95c5ae'],
                borderWidth: 1,
            },
        ],
    };

    const monthData = {
        labels: statisticOrderByMonth.arrayMonthLable || [],
        datasets: [
            {
                label: 'Doanh thu theo tháng (VNĐ)',
                data: statisticOrderByMonth.arrayMonthValue || [],
                borderColor: '#167456',
                backgroundColor: 'rgba(40, 136, 104, 0.13)',
                fill: true,
                tension: 0.3,
            },
        ],
    };

    const dayData = {
        labels: statisticOrderByDay.arrayDayLable || [],
        datasets: [
            {
                label: 'Doanh thu theo ngày (VNĐ)',
                data: statisticOrderByDay.arrayDayValue || [],
                backgroundColor: '#258166',
            },
        ],
    };

    const cards = [
        ['Đơn hàng', 'countOrder', 'bag-shopping', 'list-order'],
        ['Sản phẩm', 'countProduct', 'shirt', 'list-product'],
        ['Đánh giá', 'countReview', 'star', 'list-product'],
        ['Thành viên', 'countUser', 'users', safeParseUser()?.roleId === USER_ROLE.ADMIN ? 'list-user' : null],
    ];
    return (
        <div className="container-fluid px-4 ea-dashboard">
            <div className="ea-heading">
                <h1>Tổng quan</h1>
                <Link className="btn btn-primary" to="/admin/add-product"><i className="ti-plus me-2" />Thêm sản phẩm</Link>
            </div>
            <div className="ea-metrics">
                {cards.map(([title, field, icon, to]) => {
                    const content = <><i className={'fas fa-' + icon} /><span>{title}</span>
                        <strong>{countCard?.[field]?.toLocaleString('vi-VN') ?? '—'}</strong></>;
                    return to ? <Link key={field} to={'/admin/' + to}>{content}</Link> : <div key={field}>{content}</div>;
                })}
            </div>
            <div className="row">
                <div className="col-xl-8 mb-4">
                    <div className="card h-100">
                        <div className="card-header d-flex justify-content-between align-items-center">
                            <span>
                                <i className="fas fa-chart-area me-1" />
                                Doanh thu theo tháng ({moment(year).format('YYYY')})
                            </span>
                            <DatePicker
                                selected={year}
                                onChange={(date) => {
                                    if (!date) return;
                                    setYear(date);
                                    loadStatisticByMonth(date.getFullYear());
                                }}
                                showYearPicker
                                dateFormat="yyyy"
                                className="form-control form-control-sm"
                            />
                        </div>
                        <div className="card-body">
                            <Line data={monthData} options={{ responsive: true }} />
                        </div>
                    </div>
                </div>

                <div className="col-xl-4 mb-4">
                    <div className="card h-100">
                        <div className="card-header">
                            <i className="fas fa-chart-pie me-1" />
                            Trạng thái đơn hàng
                        </div>
                        <div className="card-body">
                            <div className="d-flex gap-2 mb-3 flex-wrap">
                                <select
                                    className="form-select form-select-sm"
                                    style={{ width: 'auto' }}
                                    value={type}
                                    onChange={(e) => setType(e.target.value)}
                                >
                                    <option value="day">Khoảng ngày</option>
                                    <option value="month">Theo tháng</option>
                                    <option value="year">Theo năm</option>
                                </select>
                                {type === 'day' && (
                                    <DatePicker
                                        selectsRange
                                        startDate={startDate}
                                        endDate={endDate}
                                        onChange={(update) => setDateRange(update)}
                                        dateFormat="dd/MM/yyyy"
                                        className="form-control form-control-sm"
                                        placeholderText="Chọn khoảng ngày"
                                    />
                                )}
                                {type === 'month' && (
                                    <DatePicker
                                        selected={month}
                                        onChange={(d) => d && setMonth(d)}
                                        showMonthYearPicker
                                        dateFormat="MM/yyyy"
                                        className="form-control form-control-sm"
                                    />
                                )}
                                {type === 'year' && (
                                    <DatePicker
                                        selected={year}
                                        onChange={(d) => d && setYear(d)}
                                        showYearPicker
                                        dateFormat="yyyy"
                                        className="form-control form-control-sm"
                                    />
                                )}
                                <button
                                    type="button"
                                    className="btn btn-sm btn-primary"
                                    onClick={handleFilterStatusOrder}
                                >
                                    Lọc
                                </button>
                            </div>
                            <Pie
                                data={pieData}
                                options={{
                                    responsive: true,
                                    plugins: {
                                        legend: {
                                            position: 'bottom',
                                            labels: { padding: 14, boxWidth: 14 },
                                        },
                                    },
                                }}
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="card mb-4">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <span>
                        <i className="fas fa-chart-bar me-1" />
                        Doanh thu theo ngày ({moment(month).format('MM/YYYY')})
                    </span>
                    <DatePicker
                        selected={month}
                        onChange={(date) => {
                            if (!date) return;
                            setMonth(date);
                            loadStatisticByDay(date.getFullYear(), date.getMonth() + 1);
                        }}
                        showMonthYearPicker
                        dateFormat="MM/yyyy"
                        className="form-control form-control-sm"
                    />
                </div>
                <div className="card-body">
                    <Bar data={dayData} options={{ responsive: true }} />
                </div>
            </div>
        </div>
    );
};

export default Home;
