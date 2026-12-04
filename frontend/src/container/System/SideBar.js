import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { safeParseUser } from '../../utils/CommonUtils';
import { USER_ROLE } from '../../utils/constant';

const SidebarGroup = ({ id, iconClass, title, isOpen, onToggle, links }) => (
    <>
        <a
            className={`nav-link${isOpen ? '' : ' collapsed'}`}
            href={`#${id}`}
            onClick={(e) => {
                e.preventDefault();
                onToggle(id);
            }}
            aria-expanded={isOpen}
        >
            <div className="sb-nav-link-icon">
                <i className={iconClass} />
            </div>
            {title}
            <div className="sb-sidenav-collapse-arrow">
                <i className="fas fa-angle-down" />
            </div>
        </a>
        <div className={`collapse${isOpen ? ' show' : ''}`} id={id}>
            <nav className="sb-sidenav-menu-nested nav">
                {links.map((item) => (
                    <Link key={item.to} to={item.to} className="nav-link">
                        {item.label}
                    </Link>
                ))}
            </nav>
        </div>
    </>
);

const SideBar = () => {
    const [user, setUser] = useState(null);
    const [openGroup, setOpenGroup] = useState('');

    useEffect(() => {
        setUser(safeParseUser());
    }, []);

    const toggleGroup = (id) => {
        setOpenGroup((prev) => (prev === id ? '' : id));
    };

    const isSuperAdmin = user?.roleId === USER_ROLE.ADMIN;

    return (
        <div id="layoutSidenav_nav">
            <nav className="sb-sidenav accordion sb-sidenav-dark" id="sidenavAccordion">
                <div className="sb-sidenav-menu">
                    <div className="nav">
                        <div className="sb-sidenav-menu-heading">Tổng quan</div>
                        <Link to="/admin" className="nav-link">
                            <div className="sb-nav-link-icon">
                                <i className="fas fa-tachometer-alt" />
                            </div>
                            Trang chủ
                        </Link>

                        <div className="sb-sidenav-menu-heading">Quản lý</div>

                        {isSuperAdmin && (
                            <SidebarGroup
                                id="collapseUsers"
                                iconClass="fas fa-users"
                                title="Quản lý người dùng"
                                isOpen={openGroup === 'collapseUsers'}
                                onToggle={toggleGroup}
                                links={[
                                    { to: '/admin/list-user', label: 'Danh sách người dùng' },
                                    { to: '/admin/add-user', label: 'Thêm người dùng' },
                                ]}
                            />
                        )}

                        <SidebarGroup
                            id="collapseCategory"
                            iconClass="fas fa-list-ol"
                            title="Quản lý danh mục"
                            isOpen={openGroup === 'collapseCategory'}
                            onToggle={toggleGroup}
                            links={[
                                { to: '/admin/list-category', label: 'Danh sách danh mục' },
                                { to: '/admin/add-category', label: 'Thêm danh mục' },
                            ]}
                        />

                        <SidebarGroup
                            id="collapseBrand"
                            iconClass="far fa-copyright"
                            title="Quản lý nhãn hàng"
                            isOpen={openGroup === 'collapseBrand'}
                            onToggle={toggleGroup}
                            links={[
                                { to: '/admin/list-brand', label: 'Danh sách nhãn hàng' },
                                { to: '/admin/add-brand', label: 'Thêm nhãn hàng' },
                            ]}
                        />

                        <SidebarGroup
                            id="collapseProduct"
                            iconClass="fas fa-tshirt"
                            title="Quản lý sản phẩm"
                            isOpen={openGroup === 'collapseProduct'}
                            onToggle={toggleGroup}
                            links={[
                                { to: '/admin/list-product', label: 'Danh sách sản phẩm' },
                                { to: '/admin/add-product', label: 'Thêm sản phẩm' },
                            ]}
                        />

                        <SidebarGroup
                            id="collapseBanner"
                            iconClass="fab fa-adversal"
                            title="Quản lý băng rôn"
                            isOpen={openGroup === 'collapseBanner'}
                            onToggle={toggleGroup}
                            links={[
                                { to: '/admin/list-banner', label: 'Danh sách băng rôn' },
                                { to: '/admin/add-banner', label: 'Thêm băng rôn' },
                            ]}
                        />

                        <SidebarGroup
                            id="collapseSubject"
                            iconClass="fab fa-blogger"
                            title="Quản lý chủ đề"
                            isOpen={openGroup === 'collapseSubject'}
                            onToggle={toggleGroup}
                            links={[
                                { to: '/admin/list-subject', label: 'Danh sách chủ đề' },
                                { to: '/admin/add-subject', label: 'Thêm chủ đề' },
                            ]}
                        />

                        <SidebarGroup
                            id="collapseBlog"
                            iconClass="fas fa-feather-alt"
                            title="Quản lý bài đăng"
                            isOpen={openGroup === 'collapseBlog'}
                            onToggle={toggleGroup}
                            links={[
                                { to: '/admin/list-blog', label: 'Danh sách bài đăng' },
                                { to: '/admin/add-blog', label: 'Thêm bài đăng' },
                            ]}
                        />

                        <SidebarGroup
                            id="collapseShip"
                            iconClass="fas fa-shipping-fast"
                            title="Quản lý loại ship"
                            isOpen={openGroup === 'collapseShip'}
                            onToggle={toggleGroup}
                            links={[
                                { to: '/admin/list-typeship', label: 'DS loại giao hàng' },
                                { to: '/admin/add-typeship', label: 'Thêm loại giao hàng' },
                            ]}
                        />

                        <SidebarGroup
                            id="collapseVoucher"
                            iconClass="fas fa-percentage"
                            title="Quản lý voucher"
                            isOpen={openGroup === 'collapseVoucher'}
                            onToggle={toggleGroup}
                            links={[
                                { to: '/admin/list-typevoucher', label: 'DS loại khuyến mãi' },
                                { to: '/admin/list-voucher', label: 'DS mã khuyến mãi' },
                                { to: '/admin/add-typevoucher', label: 'Thêm loại khuyến mãi' },
                                { to: '/admin/add-voucher', label: 'Thêm mã khuyến mãi' },
                            ]}
                        />

                        <SidebarGroup
                            id="collapseSupplier"
                            iconClass="fa-solid fa-truck-field"
                            title="Quản lý NCC"
                            isOpen={openGroup === 'collapseSupplier'}
                            onToggle={toggleGroup}
                            links={[
                                { to: '/admin/list-supplier', label: 'Danh sách NCC' },
                                { to: '/admin/add-supplier', label: 'Thêm nhà cung cấp' },
                            ]}
                        />

                        <SidebarGroup
                            id="collapseReceipt"
                            iconClass="fa-solid fa-file-import"
                            title="Quản lý nhập hàng"
                            isOpen={openGroup === 'collapseReceipt'}
                            onToggle={toggleGroup}
                            links={[
                                { to: '/admin/list-receipt', label: 'Danh sách nhập hàng' },
                                { to: '/admin/add-receipt', label: 'Thêm nhập hàng' },
                            ]}
                        />

                        <SidebarGroup
                            id="collapseOrder"
                            iconClass="fas fa-cart-plus"
                            title="Quản lý đơn hàng"
                            isOpen={openGroup === 'collapseOrder'}
                            onToggle={toggleGroup}
                            links={[{ to: '/admin/list-order', label: 'Danh sách đơn hàng' }]}
                        />

                        <SidebarGroup
                            id="collapseMessage"
                            iconClass="fa-brands fa-facebook-messenger"
                            title="Quản lý tin nhắn"
                            isOpen={openGroup === 'collapseMessage'}
                            onToggle={toggleGroup}
                            links={[{ to: '/admin/chat', label: 'Messenger' }]}
                        />

                        {isSuperAdmin && (
                            <>
                                <SidebarGroup
                                    id="collapseStatistic"
                                    iconClass="fa-solid fa-chart-line"
                                    title="Thống kê"
                                    isOpen={openGroup === 'collapseStatistic'}
                                    onToggle={toggleGroup}
                                    links={[
                                        { to: '/admin/turnover', label: 'Thống kê doanh thu' },
                                        { to: '/admin/profit', label: 'Thống kê lợi nhuận' },
                                        { to: '/admin/stock-product', label: 'Thống kê tồn kho' },
                                    ]}
                                />

                                <SidebarGroup
                                    id="collapseBlockchain"
                                    iconClass="fa-solid fa-cubes"
                                    title="Blockchain Audit"
                                    isOpen={openGroup === 'collapseBlockchain'}
                                    onToggle={toggleGroup}
                                    links={[
                                        { to: '/admin/BlockchainLogDB', label: 'Bản ghi trên CSDL' },
                                        { to: '/admin/BlockchainLogLC', label: 'Bản ghi On-Chain' },
                                    ]}
                                />
                            </>
                        )}
                    </div>
                </div>

                <div className="sb-sidenav-footer">
                    <div className="small">Đăng nhập với:</div>
                    {user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email : 'Quản trị viên'}
                </div>
            </nav>
        </div>
    );
};

export default SideBar;
