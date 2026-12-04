import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { toast } from 'react-toastify';
import { paymentOrderSuccessService } from '../../services/orderService';
import { getItemCartStart } from '../../action/ShopCartAction';
import { safeParseUser } from '../../utils/CommonUtils';

function PaymentSuccess() {
    const { search } = useLocation();
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const [status, setStatus] = useState('loading');
    const [message, setMessage] = useState('Đang xác thực thanh toán PayPal từ máy chủ...');

    useEffect(() => {
        let isMounted = true;
        const query = new URLSearchParams(search);
        const token = query.get('token');
        const PayerID = query.get('PayerID');
        const paymentId = query.get('paymentId');
        const orderId = query.get('orderId') || sessionStorage.getItem('pendingPaypalOrderId');

        const capturePaypal = async () => {
            if (!token && !paymentId) {
                if (isMounted) {
                    setStatus('error');
                    setMessage('Thiếu mã xác thực thanh toán PayPal.');
                }
                return;
            }

            const res = await paymentOrderSuccessService({
                token,
                PayerID,
                paymentId,
                orderId,
            });
            sessionStorage.removeItem('pendingPaypalOrderId');

            if (!isMounted) return;
            const userData = safeParseUser();

            if (res && res.errCode === 0) {
                setStatus('success');
                setMessage(res.errMessage || 'Thanh toán đơn hàng PayPal thành công!');
                toast.success('Thanh toán hóa đơn thành công!');
                if (userData?.id) {
                    dispatch(getItemCartStart(userData.id));
                    setTimeout(() => {
                        navigate(`/user/order/${userData.id}`);
                    }, 2000);
                }
            } else {
                setStatus('error');
                setMessage(res?.errMessage || 'Xác nhận thanh toán PayPal thất bại.');
                toast.error(res?.errMessage || 'Thanh toán PayPal không thành công');
            }
        };

        capturePaypal();
        return () => {
            isMounted = false;
        };
    }, [search, dispatch, navigate]);

    const userData = safeParseUser();

    return (
        <div className="container py-5 text-center" style={{ minHeight: '55vh' }}>
            {status === 'loading' && (
                <div className="py-5">
                    <div className="spinner-border text-success mb-3" role="status" />
                    <h4>{message}</h4>
                </div>
            )}
            {status === 'success' && (
                <div className="py-5">
                    <i className="fas fa-check-circle text-success fa-4x mb-3" />
                    <h4 className="text-success mb-2">{message}</h4>
                    <p className="text-muted mb-4">Đang chuyển hướng tới trang đơn hàng của bạn...</p>
                    {userData?.id && (
                        <Link to={`/user/order/${userData.id}`} className="btn btn-success">
                            Xem đơn hàng của tôi
                        </Link>
                    )}
                </div>
            )}
            {status === 'error' && (
                <div className="py-5">
                    <i className="fas fa-times-circle text-danger fa-4x mb-3" />
                    <h4 className="text-danger mb-2">Thanh toán không thành công</h4>
                    <p className="text-muted mb-4">{message}</p>
                    <Link to="/shopcart" className="btn btn-primary me-2">
                        Quay lại giỏ hàng
                    </Link>
                    <Link to="/" className="btn btn-outline-secondary">
                        Về trang chủ
                    </Link>
                </div>
            )}
        </div>
    );
}

export default PaymentSuccess;
