import React from 'react';
import { Link } from 'react-router-dom';

const AboutPage = () => {
    return (
        <>
            <section className="banner_area">
                <div className="banner_inner d-flex align-items-center">
                    <div className="container">
                        <div className="banner_content d-md-flex justify-content-between align-items-center">
                            <div className="mb-3 mb-md-0">
                                <h2>Giới thiệu về Eiser Shop</h2>
                                <p>Nền tảng thương mại điện tử thời trang minh bạch với công nghệ Blockchain Audit Log</p>
                            </div>
                            <div className="page_link">
                                <Link to="/">Trang chủ</Link>
                                <Link to="/about">Giới thiệu</Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="section_gap">
                <div className="container">
                    <div className="row align-items-center mb-5">
                        <div className="col-lg-6 mb-4 mb-lg-0">
                            <img
                                src="/resources/img/banner/banner-bg.jpg"
                                alt="Eiser Shop"
                                className="img-fluid rounded shadow-sm"
                                style={{ width: '100%', maxHeight: '380px', objectFit: 'cover' }}
                            />
                        </div>
                        <div className="col-lg-6">
                            <h3 className="mb-3" style={{ color: '#2a2a2a', fontWeight: 700 }}>
                                Mua sắm minh bạch — Bảo vệ toàn vẹn dữ liệu
                            </h3>
                            <p className="text-muted mb-3">
                                Eiser Shop là hệ thống thương mại điện tử hiện đại kết hợp lưu trữ bằng chứng kiểm toán trên
                                chuỗi khối (Blockchain). Mọi thay đổi quan trọng về đơn hàng, tồn kho và sản phẩm đều được
                                băm SHA-256 liên kết chuỗi và đồng bộ lên Smart Contract nhằm chống chỉnh sửa trái phép.
                            </p>
                            <p className="text-muted mb-4">
                                Chúng tôi cam kết mang đến trải nghiệm mua sắm trực tuyến an toàn, thanh toán linh hoạt
                                (COD, VNPay, PayPal), giao hàng nhanh chóng và hỗ trợ khách hàng thời gian thực.
                            </p>
                            <Link to="/shop" className="main_btn">
                                Khám phá cửa hàng
                            </Link>
                        </div>
                    </div>

                    <div className="row g-4 text-center">
                        <div className="col-md-4">
                            <div className="p-4 border rounded h-100 bg-white shadow-sm">
                                <i className="fas fa-shield-alt fa-2x mb-3" style={{ color: '#71cd14' }} />
                                <h5 className="fw-bold">Kiểm toán Blockchain</h5>
                                <p className="text-muted small mb-0">
                                    Dữ liệu giao dịch quan trọng được băm và lưu dấu vết bất biến trên Smart Contract Ethereum/Ganache.
                                </p>
                            </div>
                        </div>
                        <div className="col-md-4">
                            <div className="p-4 border rounded h-100 bg-white shadow-sm">
                                <i className="fas fa-credit-card fa-2x mb-3" style={{ color: '#71cd14' }} />
                                <h5 className="fw-bold">Thanh toán an toàn</h5>
                                <p className="text-muted small mb-0">
                                    Tích hợp cổng thanh toán VNPay, PayPal và thanh toán khi nhận hàng (COD) được xác thực phía máy chủ.
                                </p>
                            </div>
                        </div>
                        <div className="col-md-4">
                            <div className="p-4 border rounded h-100 bg-white shadow-sm">
                                <i className="fas fa-headset fa-2x mb-3" style={{ color: '#71cd14' }} />
                                <h5 className="fw-bold">Hỗ trợ trực tuyến 24/7</h5>
                                <p className="text-muted small mb-0">
                                    Hệ thống nhắn tin trực tiếp giúp khách hàng kết nối nhanh chóng với đội ngũ chăm sóc khách hàng.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
};

export default AboutPage;
