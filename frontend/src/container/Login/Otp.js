import React, { useEffect, useRef, useState } from 'react';
import { RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { toast } from 'react-toastify';
import './Otp.scss';
import { authentication, isFirebaseConfigured } from '../../utils/firebase';
import { registerPhoneService, createNewUser, handleLoginService } from '../../services/userService';
import { USER_ROLE } from '../../utils/constant';

const Otp = ({ dataUser, onBack }) => {
    const [inputValues, setInputValues] = useState({
        so1: '',
        so2: '',
        so3: '',
        so4: '',
        so5: '',
        so6: '',
    });
    const [loading, setLoading] = useState(false);
    const confirmationResultRef = useRef(null);
    const recaptchaRef = useRef(null);

    const formatVnPhone = (phone) => {
        if (!phone) return '';
        const cleaned = String(phone).trim();
        if (cleaned.startsWith('+')) return cleaned;
        if (cleaned.startsWith('0')) return `+84${cleaned.slice(1)}`;
        return `+84${cleaned}`;
    };

    const configureCaptcha = () => {
        if (!authentication) return null;
        if (recaptchaRef.current) {
            try {
                recaptchaRef.current.clear();
            } catch {
                // ignore cleanup errors
            }
        }
        recaptchaRef.current = new RecaptchaVerifier(authentication, 'sign-in-button', {
            size: 'invisible',
        });
        return recaptchaRef.current;
    };

    const sendOtp = async (isResend = false) => {
        if (!isFirebaseConfigured || !authentication) {
            toast.warning('Firebase Phone Auth chưa được cấu hình.');
            return;
        }
        try {
            const appVerifier = !isResend || !recaptchaRef.current ? configureCaptcha() : recaptchaRef.current;
            const phoneNumber = formatVnPhone(dataUser?.phonenumber);
            if (!phoneNumber) {
                toast.error('Số điện thoại không hợp lệ');
                return;
            }
            const confirmationResult = await signInWithPhoneNumber(authentication, phoneNumber, appVerifier);
            confirmationResultRef.current = confirmationResult;
            toast.success('Đã gửi mã OTP vào số điện thoại của bạn');
        } catch (error) {
            console.error('OTP send error:', error);
            toast.error('Gửi mã OTP thất bại, vui lòng thử lại!');
        }
    };

    useEffect(() => {
        if (dataUser?.phonenumber && isFirebaseConfigured && authentication) {
            sendOtp(false);
        }
        return () => {
            if (recaptchaRef.current) {
                try {
                    recaptchaRef.current.clear();
                } catch {
                    // ignore
                }
            }
        };
    }, [dataUser?.phonenumber]);

    const handleOnChange = (event) => {
        const { name, value } = event.target;
        const digit = value.replace(/\D/g, '').slice(0, 1);
        setInputValues((prev) => ({ ...prev, [name]: digit }));
    };

    const completeRedirect = (user, accessToken) => {
        localStorage.setItem('userData', JSON.stringify(user));
        localStorage.setItem('token', JSON.stringify(accessToken));
        if (user.roleId === USER_ROLE.ADMIN || user.roleId === USER_ROLE.STAFF) {
            window.location.href = '/admin';
        } else {
            window.location.href = '/';
        }
    };

    const submitOTP = async () => {
        // Keep OTP strictly as 6-character string so leading zeros are NEVER stripped!
        const code = `${inputValues.so1}${inputValues.so2}${inputValues.so3}${inputValues.so4}${inputValues.so5}${inputValues.so6}`;
        if (code.length !== 6) {
            toast.error('Vui lòng nhập đủ 6 chữ số OTP');
            return;
        }
        if (!confirmationResultRef.current) {
            toast.error('Chưa có phiên xác thực OTP. Vui lòng bấm Gửi lại.');
            return;
        }

        setLoading(true);
        try {
            const result = await confirmationResultRef.current.confirm(code);
            const idToken = await result.user.getIdToken();
            toast.success('Đã xác minh số điện thoại!');

            // Call secure server endpoint verifying Firebase Phone Auth ID token
            let res = await registerPhoneService({
                idToken,
                email: dataUser.email,
                lastName: dataUser.lastName,
                phonenumber: dataUser.phonenumber,
                password: dataUser.password,
            });

            if (res && res.errCode === 0) {
                toast.success('Tạo tài khoản thành công!');
                if (res.user && res.accessToken) {
                    completeRedirect(res.user, res.accessToken);
                    return;
                }
                const loginRes = await handleLoginService({
                    email: dataUser.email,
                    password: dataUser.password,
                });
                if (loginRes && loginRes.errCode === 0) {
                    completeRedirect(loginRes.user, loginRes.accessToken);
                }
            } else if (res?.errCode === 503) {
                // Fallback if backend Firebase Admin isn't configured
                const createRes = await createNewUser({
                    email: dataUser.email,
                    lastName: dataUser.lastName,
                    phonenumber: dataUser.phonenumber,
                    password: dataUser.password,
                });
                if (createRes && createRes.errCode === 0) {
                    const loginRes = await handleLoginService({
                        email: dataUser.email,
                        password: dataUser.password,
                    });
                    if (loginRes && loginRes.errCode === 0) {
                        completeRedirect(loginRes.user, loginRes.accessToken);
                    }
                } else {
                    toast.error(createRes?.errMessage || 'Tạo tài khoản thất bại');
                }
            } else {
                toast.error(res?.errMessage || 'Đăng ký thất bại');
            }
        } catch (error) {
            console.error('OTP verify error:', error);
            toast.error('Mã OTP không đúng hoặc đã hết hạn!');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container d-flex justify-content-center align-items-center container_Otp">
            <div className="card text-center shadow-sm">
                <div className="card-header p-4 bg-success text-white">
                    <i className="fas fa-mobile-alt fa-3x mb-2" />
                    <h5 className="mb-2 text-white">XÁC THỰC OTP</h5>
                    <div>
                        <small>Mã đã được gửi tới số điện thoại {dataUser?.phonenumber}</small>
                    </div>
                </div>
                <div className="card-body">
                    <div className="input-container d-flex flex-row justify-content-center mt-2">
                        {['so1', 'so2', 'so3', 'so4', 'so5', 'so6'].map((field) => (
                            <input
                                key={field}
                                value={inputValues[field]}
                                name={field}
                                onChange={handleOnChange}
                                type="text"
                                inputMode="numeric"
                                className="m-1 text-center form-control rounded"
                                maxLength={1}
                            />
                        ))}
                    </div>
                    <div className="mt-2">
                        <small>
                            Bạn không nhận được OTP?{' '}
                            <button
                                type="button"
                                onClick={() => sendOtp(true)}
                                className="btn btn-link btn-sm p-0 text-decoration-none"
                            >
                                Gửi lại
                            </button>
                        </small>
                    </div>
                    <div className="mt-3 mb-2 d-flex justify-content-center gap-2">
                        <div id="sign-in-button" />
                        {onBack && (
                            <button type="button" onClick={onBack} className="btn btn-outline-secondary px-3">
                                Quay lại
                            </button>
                        )}
                        <button
                            type="button"
                            disabled={loading}
                            onClick={submitOTP}
                            className="btn btn-success px-4 verify-btn"
                        >
                            {loading ? 'Đang xác thực...' : 'Xác thực'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Otp;
