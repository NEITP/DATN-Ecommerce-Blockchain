import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { paymentOrderVnpayService } from '../../services/orderService';
import './OrderHomePage.scss';
import { toast } from 'react-toastify';
import CommonUtils from '../../utils/CommonUtils';

function VnpayPaymentPage() {
    const location = useLocation();
    const navigate = useNavigate();
    const checkoutPayload = location.state?.checkoutPayload;
    const displayTotal = location.state?.displayTotal || 0;

    const [loading, setLoading] = useState(false);
    const [inputValues, setInputValues] = useState({
        orderType: 'billpayment',
        orderDescription: 'Thanh toan don hang Eiser Shop',
        bankCode: '',
        language: 'vn',
    });

    const handleOnChange = (event) => {
        const { name, value } = event.target;
        setInputValues((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmitVnpay = async () => {
        if (!checkoutPayload) {
            toast.error('Phiên thanh toán đã hết hạn. Vui lòng quay lại giỏ hàng.');
            navigate('/shopcart');
            return;
        }

        setLoading(true);
        try {
            // Server computes exact VND amount from DB and creates pending order
            const res = await paymentOrderVnpayService({
                ...checkoutPayload,
                orderType: inputValues.orderType,
                orderDescription: inputValues.orderDescription,
                bankCode: inputValues.bankCode,
                language: inputValues.language,
            });

            if (res && (res.errCode === 0 || res.errCode === 200) && res.link) {
                window.location.href = res.link;
            } else {
                toast.error(res?.errMessage || 'Khởi tạo thanh toán VNPAY thất bại!');
                if (res?.errCode === 13) navigate('/shopcart', { replace: true });
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <div className="wrap-order">
                <div className="wrap-heading-order">
                    <NavLink to="/" className="navbar-brand logo_h">
                        <img src="/resources/img/logo.png" alt="Eiser Shop" />
                    </NavLink>
                    <span>Thanh Toán VNPAY</span>
                </div>

                <div className="wrap-order-item">
                    <section className="cart_area">
                        <div className="container">
                            <div className="cart_inner">
                                <div className="col-md-12">
                                    <div className="p-3 py-5">
                                        {!checkoutPayload ? (
                                            <div className="alert alert-warning">
                                                Không tìm thấy thông tin đơn hàng. Vui lòng quay lại{' '}
                                                <NavLink to="/shopcart">giỏ hàng</NavLink> để đặt hàng lại.
                                            </div>
                                        ) : (
                                            <>
                                                <div className="d-flex justify-content-between align-items-center mb-3">
                                                    <h4>Thông tin thanh toán VNPAY</h4>
                                                </div>
                                                <div className="row mt-2">
                                                    <div className="col-md-12">
                                                        <label className="labels">Loại hàng hóa</label>
                                                        <select
                                                            value={inputValues.orderType}
                                                            onChange={handleOnChange}
                                                            name="orderType"
                                                            className="form-control"
                                                        >
                                                            <option value="billpayment">Thanh toán hóa đơn</option>
                                                        </select>
                                                    </div>
                                                </div>
                                                <div className="row mt-2">
                                                    <div className="col-md-12">
                                                        <label className="labels">Số tiền ước tính (máy chủ xác thực)</label>
                                                        <input
                                                            disabled
                                                            value={CommonUtils.formatter.format(displayTotal)}
                                                            type="text"
                                                            className="form-control"
                                                        />
                                                    </div>
                                                </div>
                                                <div className="row mt-2">
                                                    <div className="col-md-12">
                                                        <label className="labels">Nội dung thanh toán</label>
                                                        <input
                                                            value={inputValues.orderDescription}
                                                            onChange={handleOnChange}
                                                            name="orderDescription"
                                                            type="text"
                                                            className="form-control"
                                                        />
                                                    </div>
                                                </div>
                                                <div className="row mt-2">
                                                    <div className="col-md-12">
                                                        <label className="labels">Ngân hàng</label>
                                                        <select
                                                            value={inputValues.bankCode}
                                                            onChange={handleOnChange}
                                                            name="bankCode"
                                                            className="form-control"
                                                        >
                                                            <option value="">Không chọn (Cổng VNPAY)</option>
                                                            <option value="VNPAYQR">Ngân hàng VNPAYQR</option>
                                                            <option value="NCB">Ngân hàng NCB</option>
                                                            <option value="SCB">Ngân hàng SCB</option>
                                                            <option value="SACOMBANK">Ngân hàng SACOMBANK</option>
                                                            <option value="EXIMBANK">Ngân hàng EXIMBANK</option>
                                                            <option value="MSBANK">Ngân hàng MSBANK</option>
                                                            <option value="NAMABANK">Ngân hàng NAMABANK</option>
                                                            <option value="VISA">Thẻ quốc tế VISA</option>
                                                            <option value="VIETINBANK">Ngân hàng VIETINBANK</option>
                                                            <option value="VIETCOMBANK">Ngân hàng VIETCOMBANK</option>
                                                            <option value="HDBANK">Ngân hàng HDBANK</option>
                                                            <option value="TPBANK">Ngân hàng TPBank</option>
                                                            <option value="BIDV">Ngân hàng BIDV</option>
                                                            <option value="TECHCOMBANK">Ngân hàng Techcombank</option>
                                                            <option value="VPBANK">Ngân hàng VPBank</option>
                                                            <option value="AGRIBANK">Ngân hàng AGRIBANK</option>
                                                            <option value="MBBANK">Ngân hàng MBBank</option>
                                                            <option value="ACB">Ngân hàng ACB</option>
                                                            <option value="OCB">Ngân hàng OCB</option>
                                                            <option value="SHB">Ngân hàng SHB</option>
                                                        </select>
                                                    </div>
                                                </div>
                                                <div className="row mt-2">
                                                    <div className="col-md-12">
                                                        <label className="labels">Ngôn ngữ</label>
                                                        <select
                                                            value={inputValues.language}
                                                            onChange={handleOnChange}
                                                            name="language"
                                                            className="form-control"
                                                        >
                                                            <option value="vn">Tiếng Việt</option>
                                                            <option value="en">English</option>
                                                        </select>
                                                    </div>
                                                </div>

                                                <div className="mt-4 d-flex gap-2">
                                                    <button
                                                        type="button"
                                                        disabled={loading}
                                                        onClick={handleSubmitVnpay}
                                                        className="btn btn-primary profile-button"
                                                    >
                                                        {loading ? 'Đang chuyển hướng...' : 'Thanh Toán VNPAY'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => navigate(-1)}
                                                        className="btn btn-outline-secondary"
                                                    >
                                                        Quay lại
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
            <div style={{ width: '100%', height: '80px', backgroundColor: '#f5f5f5' }} />
        </>
    );
}

export default VnpayPaymentPage;
