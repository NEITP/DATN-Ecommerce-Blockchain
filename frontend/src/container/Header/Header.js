import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { getItemCartStart } from '../../action/ShopCartAction';
import { listRoomOfUser } from '../../services/messageService';
import { useSocket } from '../../context/SocketContext';
import { useStorefront } from '../../context/StorefrontContext';
import TopMenu from './TopMenu';
import InstantSearch from './InstantSearch';

function Tool({ to, label, icon, count }) {
    return <Link to={to} aria-label={label} title={label}>
        <i className={icon} aria-hidden="true" />
        {count > 0 && <span>{count}</span>}
    </Link>;
}

export default function Header() {
    const { user, wishlist } = useStorefront();
    const [unread, setUnread] = useState(0);
    const [open, setOpen] = useState(false);
    const dispatch = useDispatch();
    const cartCount = useSelector(state => state.shopcart.listCartItem?.length || 0);
    const { socket } = useSocket();
    const location = useLocation();

    useEffect(() => { setOpen(false); }, [location]);
    useEffect(() => {
        if (user) dispatch(getItemCartStart(user.id));
    }, [dispatch, user]);
    useEffect(() => {
        if (!user) return;
        let live = true;
        const refresh = async () => {
            const res = await listRoomOfUser(user.id);
            if (live && res?.errCode === 0 && Array.isArray(res.data)) {
                const messages = res.data.flatMap(room => room.messageData || []);
                setUnread(messages.filter(item => item.unRead === 1 && item.userId !== user.id).length);
            }
        };
        refresh();
        socket?.on('sendDataServer', refresh);
        socket?.on('loadRoomServer', refresh);
        return () => {
            live = false;
            socket?.off('sendDataServer', refresh);
            socket?.off('loadRoomServer', refresh);
        };
    }, [socket, user]);

    return <>
        <TopMenu user={user} />
        <header className="es-header" onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}>
            <div className="es-width es-navigation">
                <button type="button" className="es-menu" aria-label="Danh mục điều hướng"
                    aria-controls="es-nav" aria-expanded={open} onClick={() => setOpen(!open)}>
                    <i className={open ? 'ti-close' : 'ti-menu'} />
                </button>
                <Link to="/" className="es-logo">Eiser<span>.</span></Link>
                <nav aria-label="Điều hướng chính" id="es-nav" className={open ? 'is-open' : ''}>
                    <NavLink end to="/">Trang chủ</NavLink>
                    <NavLink to="/shop">Cửa hàng</NavLink>
                    <NavLink to="/blog">Tin tức</NavLink>
                    <NavLink to="/voucher">Giảm giá</NavLink>
                    <NavLink to="/about">Giới thiệu</NavLink>
                    {user && <NavLink className="es-mobile" to={'/user/order/' + user.id}>Đơn hàng của tôi</NavLink>}
                    <NavLink className="es-mobile" to="/recently-viewed">Đã xem gần đây</NavLink>
                </nav>
                {location.pathname !== '/shop' && <InstantSearch key={location.key} />}
                <div className="es-tools">
                    <Tool to="/user/messenger" label="Tin nhắn" icon="ti-comment-alt" count={unread} />
                    <Tool to={user ? '/user/detail/' + user.id : '/login'} label="Tài khoản" icon="ti-user" />
                    <Tool to="/wishlist" label="Yêu thích" icon="ti-heart" count={wishlist.length} />
                    <Tool to="/shopcart" label="Giỏ hàng" icon="ti-bag" count={user ? cartCount : 0} />
                </div>
            </div>
        </header>
    </>;
}
