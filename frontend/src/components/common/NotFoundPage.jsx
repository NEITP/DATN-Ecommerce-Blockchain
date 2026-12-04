import React from 'react';
import { Link } from 'react-router-dom';

const NotFoundPage = () => {
    return (
        <section className="py-5" style={{ minHeight: '60vh', display: 'flex', alignItems: 'center' }}>
            <div className="container text-center">
                <h1 className="display-1 fw-bold" style={{ color: '#71cd14' }}>404</h1>
                <h3 className="mb-3">Không tìm thấy trang</h3>
                <p className="text-muted mb-4">
                    Đường dẫn bạn truy cập không tồn tại hoặc đã bị thay đổi.
                </p>
                <div className="d-flex justify-content-center gap-3">
                    <Link to="/" className="main_btn">
                        Về trang chủ
                    </Link>
                    <Link to="/shop" className="btn btn-outline-secondary d-flex align-items-center px-4">
                        Xem cửa hàng
                    </Link>
                </div>
            </div>
        </section>
    );
};

export default NotFoundPage;
