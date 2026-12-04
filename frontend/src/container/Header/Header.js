import React, { useEffect, useState, useCallback } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { getItemCartStart } from '../../action/ShopCartAction';
import { listRoomOfUser } from '../../services/messageService';
import { safeParseUser } from '../../utils/CommonUtils';
import { useSocket } from '../../context/SocketContext';
import './Header.scss';
import TopMenu from './TopMenu';

const Header = () => {
    const [quantityMessage, setQuantityMessage] = useState(0);
    const [user, setUser] = useState(null);
    const [isSticky, setIsSticky] = useState(false);
    const [navOpen, setNavOpen] = useState(false);
    const dispatch = useDispatch();
    const dataCart = useSelector((state) => state.shopcart.listCartItem || []);
    const { socket } = useSocket();

    const fetchListRoom = useCallback(async (userId) => {
        if (!userId) return;
        const res = await listRoomOfUser(userId);
        if (res && res.errCode === 0) {
            let count = 0;
            if (Array.isArray(res.data)) {
                res.data.forEach((room) => {
                    if (Array.isArray(room.messageData)) {
                        room.messageData.forEach((item) => {
                            if (item.unRead === 1 && item.userId !== userId) {
                                count += 1;
                            }
                        });
                    }
                });
            }
            setQuantityMessage(count);
        }
    }, []);

    // Properly register & clean up scroll listener inside useEffect (fixes listener leak!)
    useEffect(() => {
        const handleScroll = () => {
            setIsSticky(window.scrollY > 0);
        };
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Load user + cart + unread message count on mount
    useEffect(() => {
        const userData = safeParseUser();
        setUser(userData);
        if (userData?.id) {
            dispatch(getItemCartStart(userData.id));
            fetchListRoom(userData.id);
        }
    }, [dispatch, fetchListRoom]);

    // Subscribe to shared authenticated SocketContext (no duplicate sockets!)
    useEffect(() => {
        if (!socket || !user?.id) return undefined;

        const handleRefresh = () => {
            fetchListRoom(user.id);
        };

        socket.on('sendDataServer', handleRefresh);
        socket.on('loadRoomServer', handleRefresh);

        return () => {
            socket.off('sendDataServer', handleRefresh);
            socket.off('loadRoomServer', handleRefresh);
        };
    }, [socket, user?.id, fetchListRoom]);

    const navLinkClass = ({ isActive }) => `nav-link${isActive ? ' selected' : ''}`;
    const navLinkStyle = ({ isActive }) => (isActive ? { color: '#71cd14' } : undefined);

    return (
        <header className="header_area">
            <TopMenu user={user} />
            <div className={`main_menu${isSticky ? ' sticky' : ''}`}>
                <div className="container">
                    <nav className="navbar navbar-expand-lg navbar-light w-100">
                        <NavLink to="/" className="navbar-brand logo_h">
                            <img src="/resources/img/logo.png" alt="Eiser Shop" />
                        </NavLink>
                        <button
                            className="navbar-toggler"
                            type="button"
                            onClick={() => setNavOpen((prev) => !prev)}
                            aria-controls="navbarSupportedContent"
                            aria-expanded={navOpen}
                            aria-label="Toggle navigation"
                        >
                            <span className="icon-bar" />
                            <span className="icon-bar" />
                            <span className="icon-bar" />
                        </button>

                        <div
                            className={`collapse navbar-collapse offset w-100${navOpen ? ' show' : ''}`}
                            id="navbarSupportedContent"
                        >
                            <div className="row w-100 mr-0">
                                <div className="col-lg-9 pr-0">
                                    <ul className="nav navbar-nav center_nav pull-right">
                                        <li className="nav-item">
                                            <NavLink end to="/" className={navLinkClass} style={navLinkStyle}>
                                                Trang chủ
                                            </NavLink>
                                        </li>
                                        <li className="nav-item">
                                            <NavLink to="/shop" className={navLinkClass} style={navLinkStyle}>
                                                Cửa hàng
                                            </NavLink>
                                        </li>
                                        <li className="nav-item">
                                            <NavLink to="/blog" className={navLinkClass} style={navLinkStyle}>
                                                Tin tức
                                            </NavLink>
                                        </li>
                                        <li className="nav-item">
                                            <NavLink to="/voucher" className={navLinkClass} style={navLinkStyle}>
                                                Giảm giá
                                            </NavLink>
                                        </li>
                                        <li className="nav-item">
                                            <NavLink to="/about" className={navLinkClass} style={navLinkStyle}>
                                                Giới thiệu
                                            </NavLink>
                                        </li>
                                    </ul>
                                </div>

                                <div className="col-lg-3 pr-0">
                                    <ul className="nav navbar-nav navbar-right right_nav pull-right">
                                        <li className="nav-item">
                                            <Link to="/user/messenger" className="icons" title="Tin nhắn">
                                                <i className="fa-brands fa-facebook-messenger" />
                                            </Link>
                                            {quantityMessage > 0 && (
                                                <span className="box-message-quantity">{quantityMessage}</span>
                                            )}
                                        </li>
                                        <li className="nav-item">
                                            <Link to="/shopcart" className="icons" title="Giỏ hàng">
                                                <i className="ti-shopping-cart" />
                                            </Link>
                                            <span className="box-quantity-cart">{dataCart.length}</span>
                                        </li>
                                        <li className="nav-item">
                                            <Link
                                                to={user?.id ? `/user/detail/${user.id}` : '/login'}
                                                className="icons"
                                                title="Tài khoản"
                                            >
                                                <i className="ti-user" aria-hidden="true" />
                                            </Link>
                                        </li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </nav>
                </div>
            </div>
        </header>
    );
};

export default Header;
