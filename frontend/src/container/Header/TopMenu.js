import React from 'react';
import { Link } from 'react-router-dom';
import { clearAuthStorage } from '../../utils/CommonUtils';
import { USER_ROLE } from '../../utils/constant';

export default function TopMenu({ user }) {
    const isStaff = [USER_ROLE.ADMIN, USER_ROLE.STAFF].includes(user?.roleId);
    return <div className="es-strip">
        <div className="es-width">
            <div><a href="tel:19006868"><i className="ti-headphone-alt" /> 1900 6868</a>
                <a className="es-desktop" href="mailto:support@eisershop.vn">support@eisershop.vn</a></div>
            <div>
                {isStaff && <Link to="/admin">Quản trị</Link>}
                {user?.roleId === USER_ROLE.SHIPPER && <Link to="/shipper">Giao hàng</Link>}
                {user ? <>
                    <Link className="es-desktop" to={'/user/order/' + user.id}>Đơn hàng của tôi</Link>
                    <Link className="es-name" to={'/user/detail/' + user.id}>{user.firstName || user.email || 'Tài khoản'}</Link>
                    <button type="button" onClick={() => { clearAuthStorage(); window.location.href = '/login'; }}>Đăng xuất</button>
                </> : <><Link to="/login">Đăng nhập</Link><Link to="/login">Đăng ký</Link></>}
            </div>
        </div>
    </div>;
}
