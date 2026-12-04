import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { confirmOrderVnpay } from '../../services/orderService';
import { getItemCartStart } from '../../action/ShopCartAction';
import { safeParseUser } from '../../utils/CommonUtils';
import './OrderHomePage.scss';
import { toast } from 'react-toastify';

function VnpayPaymentSuccess() {
    const { search } = useLocation();
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const [status, setStatus] = useState('loading');
    const [message, setMessage] = useState('Đang xác thực chữ ký giao dịch VNPAY từ máy chủ...');

    useEffect(() => {
        let isMounted = true;
        const params = new URLSearchParams(search);
        const queryObj = {};
        for (const [key, value] of params.entries()) {
            queryObj[key] = value;
        }

        const verifyPayment = async () => {
            if (!queryObj.vnp_TxnRef || !queryObj.vnp_SecureHash) {
                if (isMounted) {
                    setStatus('error');
                    setMessage('Thiếu tham số xác thực giao dịch VNPAY.');
                }
                return;
            }

            const res = await confirmOrderVnpay(queryObj);
            if (!isMounted) return;

            const userData = safeParseUser();
            if (res && res.errCode === 0) {
                setStatus('success');
                setMessage(res.errMessage || 'Thanh toán đơn hàng VNPAY thành công!');
                toast.success('Thanh toán hóa đơn VNPAY thành công!');
                if (userData?.id) {
                    dispatch(getItemCartStart(userData.id));
                    setTimeout(() => {
                        navigate(`/user/order/${userData.id}`);
                    }, 2200);
                }
            } else {
                setStatus('error');
                setMessage(res?.errMessage || 'Xác thực giao dịch VNPAY thất bại hoặc giao dịch đã bị hủy.');
                toast.error(res?.errMessage || 'Thanh toán VNPAY không thành công');
            }
        };

        verifyPayment();
        return () => {
            isMounted = false;
        };
    }, [search, dispatch, navigate]);

    const userData = safeParseUser();

    return (
        <>
            <div className="wrap-order">
                <div className="wrap-heading-order">
                    <NavLink to="/" className="navbar-brand logo_h">
                        <img src="/resources/img/logo.png" alt="Eiser Shop" />
                    </NavLink>
                    <span>Kết Quả Thanh Toán VNPAY</span>
                </div>

                <div className="wrap-order-item">
                    <section className="cart_area">
                        <div className="container">
                            <div className="cart_inner text-center py-5">
                                {status === 'loading' && (
                                    <div>
                                        <div className="spinner-border text-success mb-3" role="status" />
                                        <h4>{message}</h4>
                                    </div>
                                )}
                                {status === 'success' && (
                                    <div>
                                        <i className="fas fa-check-circle text-success fa-4x mb-3" />
                                        <h4 className="text-success mb-2">{message}</h4>
                                        <p className="text-muted mb-4">Đang chuyển hướng tới trang quản lý đơn hàng...</p>
                                        {userData?.id && (
                                            <Link to={`/user/order/${userData.id}`} className="btn btn-success">
                                                Xem đơn hàng của tôi
                                            </Link>
                                        )}
                                    </div>
                                )}
                                {status === 'error' && (
                                    <div>
                                        <i className="fas fa-times-circle text-danger fa-4x mb-3" />
                                        <h4 className="text-danger mb-2">Thanh toán không thành công</h4>
                                        <p className="text-muted mb-4">{message}</p>
                                        <div className="d-flex justify-content-center gap-2">
                                            <Link to="/shopcart" className="btn btn-primary">
                                                Quay lại giỏ hàng
                                            </Link>
                                            <Link to="/" className="btn btn-outline-secondary">
                                                Về trang chủ
                                            </Link>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>
                </div>
            </div>
            <div style={{ width: '100%', height: '80px', backgroundColor: '#f5f5f5' }} />
        </>
    );
}

export default VnpayPaymentSuccess;
