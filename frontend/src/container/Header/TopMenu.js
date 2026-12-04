import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { clearAuthStorage } from '../../utils/CommonUtils';
import { USER_ROLE } from '../../utils/constant';
import './Header.scss';

const TopMenu = ({ user }) => {
    const handleLogout = () => {
        clearAuthStorage();
        window.location.href = '/login';
    };

    const name =
        user && user.id
            ? `${user.firstName ? user.firstName : ''} ${user.lastName || ''}`.trim() || user.email
            : '';

    const isAdminOrStaff = user && (user.roleId === USER_ROLE.ADMIN || user.roleId === USER_ROLE.STAFF);
    const isShipper = user && user.roleId === USER_ROLE.SHIPPER;

    return (
        <div className="top_menu">
            <div className="container">
                <div className="row">
                    <div className="col-lg-7">
                        <div className="float-left">
                            <p>Hotline: 1900 6868</p>
                            <p>Email: support@eisershop.vn</p>
                        </div>
                    </div>
                    <div className="col-lg-5">
                        <div className="float-right">
                            <ul className="right_side">
                                {isAdminOrStaff && (
                                    <li>
                                        <Link to="/admin">Quản trị</Link>
                                    </li>
                                )}
                                {isShipper && (
                                    <li>
                                        <Link to="/shipper">Giao hàng</Link>
                                    </li>
                                )}
                                <li>
                                    {user && user.id ? (
                                        <NavLink end to={`/user/detail/${user.id}`}>
                                            {name}
                                        </NavLink>
                                    ) : (
                                        <Link to="/login">Đăng nhập</Link>
                                    )}
                                </li>
                                <li style={{ cursor: 'pointer' }}>
                                    {user && user.id ? (
                                        <a href="#logout" onClick={(e) => { e.preventDefault(); handleLogout(); }}>
                                            Đăng xuất
                                        </a>
                                    ) : (
                                        <Link to="/login">Đăng ký</Link>
                                    )}
                                </li>
                                <li>
                                    <span>VI</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TopMenu;
