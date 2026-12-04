import React from 'react';
import { Link } from 'react-router-dom';

function Footer() {
    return (
        <footer className="footer-area section_gap">
            <div className="container">
                <div className="row">
                    <div className="col-lg-3 col-md-6 single-footer-widget">
                        <h4>Eiser Shop</h4>
                        <p style={{ color: '#9ca3af', fontSize: '14px', lineHeight: 1.7 }}>
                            Hệ thống thương mại điện tử thời trang hiện đại tích hợp công nghệ kiểm toán
                            dữ liệu minh bạch trên Blockchain.
                        </p>
                    </div>
                    <div className="col-lg-3 col-md-6 single-footer-widget">
                        <h4>Mua sắm</h4>
                        <ul>
                            <li><Link to="/shop">Tất cả sản phẩm</Link></li>
                            <li><Link to="/voucher">Kho mã giảm giá</Link></li>
                            <li><Link to="/shopcart">Giỏ hàng của bạn</Link></li>
                            <li><Link to="/blog">Tin tức thời trang</Link></li>
                        </ul>
                    </div>
                    <div className="col-lg-3 col-md-6 single-footer-widget">
                        <h4>Hỗ trợ khách hàng</h4>
                        <ul>
                            <li><Link to="/about">Giới thiệu cửa hàng</Link></li>
                            <li><Link to="/user/messenger">Chat trực tuyến</Link></li>
                            <li><Link to="/login">Tài khoản &amp; Đơn hàng</Link></li>
                            <li><Link to="/about">Chính sách đổi trả</Link></li>
                        </ul>
                    </div>
                    <div className="col-lg-3 col-md-6 single-footer-widget">
                        <h4>Liên hệ</h4>
                        <ul>
                            <li><span>Hotline: 1900 6868</span></li>
                            <li><span>Email: support@eisershop.vn</span></li>
                            <li><span>Thanh toán: COD, VNPay, PayPal</span></li>
                            <li><span>Kiểm toán: Blockchain SHA-256</span></li>
                        </ul>
                    </div>
                </div>
                <div className="footer-bottom row align-items-center mt-4 pt-3 border-top border-secondary">
                    <p className="footer-text m-0 col-lg-8 col-md-12">
                        &copy; {new Date().getFullYear()} Eiser Shop — DATN E-Commerce Blockchain. Bảo lưu mọi quyền.
                    </p>
                </div>
            </div>
        </footer>
    );
}

export default Footer;
