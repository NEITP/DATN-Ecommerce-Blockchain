import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { clearAuthStorage, safeParseUser } from '../../utils/CommonUtils';

export default function Header({ onToggleSidebar, open }) {
    const user = safeParseUser();
    const [menu, setMenu] = useState(false);
    return <header className="ea-top">
        <Link className="ea-brand" to="/admin">Eiser<span>.</span> <small>Quản trị</small></Link>
        <button type="button" aria-label="Menu quản trị" aria-expanded={open} aria-controls="ea-sidebar"
            onClick={onToggleSidebar}><i className="ti-menu" /></button>
        <Link className="ea-store" to="/"><i className="ti-shopping-cart" /> Cửa hàng</Link>
        <div className="ea-account" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false); }}
            onKeyDown={e => { if (e.key === 'Escape') setMenu(false); }}>
            <button type="button" aria-label="Tài khoản quản trị" aria-expanded={menu} onClick={() => setMenu(!menu)}>
                <i className="ti-user" /><span>{user?.firstName || user?.email}</span><i className="ti-angle-down" />
            </button>
            {menu && <div>
                <Link to={'/admin/infor/' + user.id}>Thông tin cá nhân</Link>
                <Link to={'/admin/change-password/' + user.id}>Đổi mật khẩu</Link>
                <button type="button" onClick={() => { clearAuthStorage(); window.location.href = '/login'; }}>Đăng xuất</button>
            </div>}
        </div>
    </header>;
}
