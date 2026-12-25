import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { safeParseUser } from '../../utils/CommonUtils';
import { USER_ROLE } from '../../utils/constant';

const groups = [
    ['Cửa hàng', [
        ['Đơn hàng', 'bag-shopping', { 'list-order': 'Danh sách đơn hàng' }],
        ['Sản phẩm', 'shirt', { 'list-product': 'Danh sách sản phẩm', 'add-product': 'Thêm sản phẩm' }],
        ['Danh mục', 'list', { 'list-category': 'Danh sách danh mục', 'add-category': 'Thêm danh mục' }],
        ['Nhãn hàng', 'tags', { 'list-brand': 'Danh sách nhãn hàng', 'add-brand': 'Thêm nhãn hàng' }],
        ['Khách hàng', 'users', { 'list-user': 'Danh sách người dùng', 'add-user': 'Thêm người dùng' }, true],
        ['Tin nhắn', 'comments', { chat: 'Hộp thư' }],
    ]],
    ['Báo cáo', [
        ['Thống kê', 'chart-line', { turnover: 'Doanh thu', profit: 'Lợi nhuận', 'stock-product': 'Tồn kho' }, true],
        ['Blockchain Audit', 'cubes', { BlockchainLogDB: 'Bản ghi trên CSDL', BlockchainLogLC: 'Bản ghi On-Chain' }, true],
    ]],
    ['Vận hành', [
        ['Nhập hàng', 'boxes-stacked', { 'list-receipt': 'Danh sách nhập hàng', 'add-receipt': 'Thêm nhập hàng' }],
        ['Nhà cung cấp', 'warehouse', { 'list-supplier': 'Danh sách nhà cung cấp', 'add-supplier': 'Thêm nhà cung cấp' }],
        ['Giao hàng', 'truck', { 'list-typeship': 'Loại giao hàng', 'add-typeship': 'Thêm loại giao hàng' }],
        ['Khuyến mãi', 'percent', { 'list-typevoucher': 'Loại khuyến mãi', 'list-voucher': 'Mã khuyến mãi',
            'add-typevoucher': 'Thêm loại khuyến mãi', 'add-voucher': 'Thêm mã khuyến mãi' }],
    ]],
    ['Nội dung', [
        ['Băng rôn', 'image', { 'list-banner': 'Danh sách băng rôn', 'add-banner': 'Thêm băng rôn' }],
        ['Chủ đề', 'book', { 'list-subject': 'Danh sách chủ đề', 'add-subject': 'Thêm chủ đề' }],
        ['Bài đăng', 'feather', { 'list-blog': 'Danh sách bài đăng', 'add-blog': 'Thêm bài đăng' }],
    ]],
];

export default function SideBar() {
    const user = safeParseUser();
    const { pathname } = useLocation();
    const [expanded, setExpanded] = useState(null);
    return <nav className="ea-sidebar" id="ea-sidebar" aria-label="Quản trị">
        <NavLink to="/admin" end><i className="fas fa-chart-pie" /> Tổng quan</NavLink>
        {groups.map(([group, items]) => {
            const allowed = items.filter(([, , , admin]) => !admin || user?.roleId === USER_ROLE.ADMIN);
            return allowed.length ? <section key={group}>
                <h2>{group}</h2>
                {allowed.map(([name, icon, links]) => {
                    const active = Object.keys(links).some(path => pathname === '/admin/' + path);
                    const open = expanded === null ? active : expanded === name;
                    if (Object.keys(links).length === 1) return (
                        <NavLink key={name} to={'/admin/' + Object.keys(links)[0]}><i className={'fas fa-' + icon} /> {name}</NavLink>
                    );
                    return <div key={name}>
                        <button type="button" aria-expanded={open} className={active ? 'active' : ''}
                            onClick={() => setExpanded(open ? '' : name)}>
                            <i className={'fas fa-' + icon} />{name}<i className={open ? 'ti-angle-up' : 'ti-angle-down'} />
                        </button>
                        {open && Object.entries(links).map(([path, label]) =>
                            <NavLink className="ea-sublink" key={path} to={'/admin/' + path}>{label}</NavLink>)}
                    </div>;
                })}
            </section> : null;
        })}
    </nav>;
}
