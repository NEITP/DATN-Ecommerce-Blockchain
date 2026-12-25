import React from 'react';
import { Link } from 'react-router-dom';
import { safeParseUser } from '../../utils/CommonUtils';

export default function Footer() {
    const user = safeParseUser();
    return <footer className="es-footer">
        <div className="es-width">
            <div className="es-footer-grid">
                <div>
                    <Link to="/" className="es-logo">Eiser<span>.</span></Link>
                    <a href="tel:19006868">1900 6868</a>
                    <a href="mailto:support@eisershop.vn">support@eisershop.vn</a>
                </div>
                <div>
                    <h3>Mua sắm</h3>
                    <Link to="/shop">Tất cả sản phẩm</Link>
                    <Link to="/voucher">Kho mã giảm giá</Link>
                    <Link to="/blog">Tin tức thời trang</Link>
                </div>
                <div>
                    <h3>Cá nhân</h3>
                    <Link to="/wishlist">Yêu thích</Link>
                    <Link to="/recently-viewed">Đã xem gần đây</Link>
                    <Link to="/shopcart">Giỏ hàng</Link>
                </div>
                <div>
                    <h3>Hỗ trợ</h3>
                    <Link to="/about">Về Eiser</Link>
                    <Link to={user ? '/user/order/' + user.id : '/login'}>Theo dõi đơn hàng</Link>
                    <Link to="/user/messenger">Trò chuyện với Eiser</Link>
                </div>
            </div>
            <small>© {new Date().getFullYear()} Eiser Shop</small>
        </div>
    </footer>;
}
