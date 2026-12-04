import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { handleVerifyEmail } from '../../../services/userService';
import './VerifyEmail.scss';

const VerifyEmail = () => {
    const [searchParams] = useSearchParams();
    const [status, setStatus] = useState('loading');
    const [message, setMessage] = useState('Đang xác thực tài khoản email của bạn...');

    useEffect(() => {
        const token = searchParams.get('token');
        const id = searchParams.get('userId');
        if (!token || !id) {
            setStatus('error');
            setMessage('Liên kết xác thực không hợp lệ hoặc đã thiếu thông tin.');
            return;
        }

        let cancelled = false;
        const verify = async () => {
            try {
                const res = await handleVerifyEmail({ token, id });
                if (cancelled) return;
                if (res && res.errCode === 0) {
                    setStatus('success');
                    setMessage('Chúc mừng! Bạn đã xác thực email thành công.');
                } else {
                    setStatus('error');
                    setMessage(res?.errMessage || 'Liên kết xác thực đã hết hạn hoặc không hợp lệ.');
                }
            } catch {
                if (!cancelled) {
                    setStatus('error');
                    setMessage('Không thể xác thực email lúc này. Vui lòng thử lại sau.');
                }
            }
        };
        verify();
        return () => {
            cancelled = true;
        };
    }, [searchParams]);

    return (
        <div className="container py-5 text-center" style={{ minHeight: '50vh' }}>
            <div className="card shadow-sm mx-auto" style={{ maxWidth: '520px' }}>
                <div className="card-body py-5">
                    {status === 'loading' && (
                        <>
                            <div className="spinner-border text-success mb-3" role="status" />
                            <h4 className="mb-2">Đang xác thực email...</h4>
                        </>
                    )}
                    {status === 'success' && (
                        <>
                            <i className="fas fa-check-circle text-success fa-3x mb-3" />
                            <h4 className="text-success mb-2">Xác thực thành công</h4>
                        </>
                    )}
                    {status === 'error' && (
                        <>
                            <i className="fas fa-times-circle text-danger fa-3x mb-3" />
                            <h4 className="text-danger mb-2">Xác thực thất bại</h4>
                        </>
                    )}
                    <p className="text-muted mb-4">{message}</p>
                    <Link to="/" className="btn btn-primary">
                        Quay về trang chủ
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default VerifyEmail;
