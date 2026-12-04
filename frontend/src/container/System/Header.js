import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { clearAuthStorage, safeParseUser } from '../../utils/CommonUtils';

const Header = ({ onToggleSidebar }) => {
    const [user, setUser] = useState(null);
    const [dropdownOpen, setDropdownOpen] = useState(false);

    useEffect(() => {
        setUser(safeParseUser());
    }, []);

    const handleLogout = () => {
        clearAuthStorage();
        window.location.href = '/login';
    };

    return (
        <nav className="sb-topnav navbar navbar-expand navbar-dark bg-dark">
            <Link className="navbar-brand ps-3" to="/admin">
                Trang quản trị
            </Link>
            <button
                type="button"
                className="btn btn-link btn-sm order-1 order-lg-0 me-4 me-lg-0"
                id="sidebarToggle"
                onClick={() => onToggleSidebar?.()}
            >
                <i className="fas fa-bars" />
            </button>

            <div className="ms-auto me-3 me-lg-4 d-flex align-items-center gap-3">
                <Link to="/" className="btn btn-outline-light btn-sm">
                    <i className="fas fa-store me-1" />
                    Cửa hàng
                </Link>
                <ul className="navbar-nav">
                    <li className="nav-item dropdown position-relative">
                        <button
                            type="button"
                            className="nav-link dropdown-toggle bg-transparent border-0"
                            onClick={() => setDropdownOpen((prev) => !prev)}
                            aria-expanded={dropdownOpen}
                        >
                            <i className="fas fa-user fa-fw" />
                        </button>
                        {dropdownOpen && (
                            <ul
                                className="dropdown-menu dropdown-menu-end show"
                                style={{ position: 'absolute', right: 0, top: '100%' }}
                            >
                                <li>
                                    <Link
                                        to={`/admin/infor/${user?.id || ''}`}
                                        className="dropdown-item"
                                        onClick={() => setDropdownOpen(false)}
                                    >
                                        {user?.firstName} {user?.lastName}
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        to={`/admin/change-password/${user?.id || ''}`}
                                        className="dropdown-item"
                                        onClick={() => setDropdownOpen(false)}
                                    >
                                        Đổi mật khẩu
                                    </Link>
                                </li>
                                <li>
                                    <hr className="dropdown-divider" />
                                </li>
                                <li>
                                    <button
                                        type="button"
                                        className="dropdown-item text-danger"
                                        onClick={handleLogout}
                                    >
                                        Đăng xuất
                                    </button>
                                </li>
                            </ul>
                        )}
                    </li>
                </ul>
            </div>
        </nav>
    );
};

export default Header;
