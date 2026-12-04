import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { signInWithPopup, FacebookAuthProvider, GoogleAuthProvider } from 'firebase/auth';
import './LoginWebPage.css';
import {
    handleLoginService,
    socialLoginService,
    checkPhonenumberEmail,
    createNewUser,
} from '../../services/userService';
import Otp from './Otp';
import { authentication, isFirebaseConfigured } from '../../utils/firebase';
import { USER_ROLE } from '../../utils/constant';

const LoginWebPage = () => {
    const navigate = useNavigate();
    const [isSignup, setIsSignup] = useState(false);
    const [loading, setLoading] = useState(false);
    const [inputValues, setInputValues] = useState({
        email: '',
        password: '',
        passwordCon: '',
        lastName: '',
        phonenumber: '',
        isOpenOtp: false,
        dataUser: {},
    });

    const handleOnChange = (event) => {
        const { name, value } = event.target;
        setInputValues((prev) => ({ ...prev, [name]: value }));
    };

    const completeLoginRedirect = (user, accessToken) => {
        localStorage.setItem('userData', JSON.stringify(user));
        localStorage.setItem('token', JSON.stringify(accessToken));

        if (user.roleId === USER_ROLE.ADMIN || user.roleId === USER_ROLE.STAFF) {
            window.location.href = '/admin';
        } else if (user.roleId === USER_ROLE.SHIPPER) {
            window.location.href = '/shipper';
        } else {
            window.location.href = '/';
        }
    };

    const handleLogin = async (event) => {
        event.preventDefault();
        if (!inputValues.email.trim() || !inputValues.password) {
            toast.error('Vui lòng nhập đầy đủ email và mật khẩu');
            return;
        }
        setLoading(true);
        try {
            const res = await handleLoginService({
                email: inputValues.email.trim(),
                password: inputValues.password,
            });
            if (res && res.errCode === 0 && res.user && res.accessToken) {
                toast.success('Đăng nhập thành công!');
                completeLoginRedirect(res.user, res.accessToken);
            } else {
                toast.error(res?.errMessage || 'Email hoặc mật khẩu không đúng');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleSaveUser = async (event) => {
        event.preventDefault();
        if (!inputValues.lastName.trim() || !inputValues.email.trim() || !inputValues.password) {
            toast.error('Vui lòng điền đầy đủ họ tên, email và mật khẩu');
            return;
        }
        if (inputValues.password.length < 6) {
            toast.error('Mật khẩu phải có ít nhất 6 ký tự');
            return;
        }
        if (inputValues.password !== inputValues.passwordCon) {
            toast.error('Mật khẩu xác nhận không khớp');
            return;
        }

        setLoading(true);
        try {
            const checkRes = await checkPhonenumberEmail({
                phonenumber: inputValues.phonenumber.trim(),
                email: inputValues.email.trim(),
            });
            if (checkRes?.isCheck === true || checkRes?.exists === true) {
                toast.error(checkRes?.errMessage || 'Email hoặc số điện thoại đã tồn tại');
                return;
            }

            const newUserPayload = {
                email: inputValues.email.trim(),
                lastName: inputValues.lastName.trim(),
                phonenumber: inputValues.phonenumber.trim(),
                password: inputValues.password,
            };

            // If Firebase Phone Auth is configured and phone number provided, use OTP verification
            if (isFirebaseConfigured && authentication && inputValues.phonenumber.trim()) {
                setInputValues((prev) => ({
                    ...prev,
                    dataUser: newUserPayload,
                    isOpenOtp: true,
                }));
                return;
            }

            // Otherwise register directly with email & password
            const createRes = await createNewUser(newUserPayload);
            if (createRes && createRes.errCode === 0) {
                toast.success('Đăng ký tài khoản thành công! Đang đăng nhập...');
                const loginRes = await handleLoginService({
                    email: newUserPayload.email,
                    password: newUserPayload.password,
                });
                if (loginRes && loginRes.errCode === 0 && loginRes.user && loginRes.accessToken) {
                    completeLoginRedirect(loginRes.user, loginRes.accessToken);
                } else {
                    setIsSignup(false);
                    navigate('/login');
                }
            } else {
                toast.error(createRes?.errMessage || 'Đăng ký tài khoản thất bại');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleSocialSignIn = async (providerType) => {
        if (!isFirebaseConfigured || !authentication) {
            toast.info('Đăng nhập mạng xã hội chưa được cấu hình trên môi trường này. Vui lòng dùng Email & Mật khẩu.');
            return;
        }
        setLoading(true);
        try {
            const provider =
                providerType === 'facebook'
                    ? new FacebookAuthProvider()
                    : new GoogleAuthProvider();
            const result = await signInWithPopup(authentication, provider);
            const idToken = await result.user.getIdToken();

            const res = await socialLoginService({ idToken });
            if (res && res.errCode === 0 && res.user && res.accessToken) {
                toast.success('Đăng nhập thành công!');
                completeLoginRedirect(res.user, res.accessToken);
            } else {
                toast.error(res?.errMessage || 'Đăng nhập mạng xã hội thất bại');
            }
        } catch (err) {
            toast.error(err?.message || 'Không thể kết nối nhà cung cấp đăng nhập');
        } finally {
            setLoading(false);
        }
    };

    if (inputValues.isOpenOtp) {
        return (
            <Otp
                dataUser={inputValues.dataUser}
                onBack={() => setInputValues((prev) => ({ ...prev, isOpenOtp: false }))}
            />
        );
    }

    return (
        <div className="box-login">
            <div className="login-container">
                <div className="login-card row g-0">
                    <div className="col-md-5 brand-panel">
                        <div className="logo">EISER<span>.</span></div>
                        <div className="heading my-4">
                            <h2>EISER</h2>
                            <p>Sự lựa chọn thời trang &amp; minh bạch Blockchain</p>
                        </div>
                        <div className="small text-secondary">
                            Bảo mật xác thực JWT &amp; đối chiếu giao dịch Blockchain
                        </div>
                    </div>

                    <div className="col-md-7 form-panel">
                        {!isSignup ? (
                            <form onSubmit={handleLogin}>
                                <h4 className="mb-4 fw-bold">Đăng nhập</h4>
                                <div className="form-group">
                                    <label htmlFor="loginEmail">Địa chỉ email</label>
                                    <input
                                        id="loginEmail"
                                        name="email"
                                        type="email"
                                        className="form-control"
                                        value={inputValues.email}
                                        onChange={handleOnChange}
                                        placeholder="example@email.com"
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="loginPassword">Mật khẩu</label>
                                    <input
                                        id="loginPassword"
                                        name="password"
                                        type="password"
                                        className="form-control"
                                        value={inputValues.password}
                                        onChange={handleOnChange}
                                        placeholder="Nhập mật khẩu"
                                        required
                                    />
                                </div>
                                <div className="d-flex align-items-center justify-content-between mt-4 mb-4">
                                    <button
                                        type="submit"
                                        className="btn-submit-auth"
                                        disabled={loading}
                                    >
                                        {loading ? 'Đang xử lý...' : 'Đăng nhập'}
                                    </button>
                                    <button
                                        type="button"
                                        className="switch-link"
                                        onClick={() => setIsSignup(true)}
                                    >
                                        Tạo tài khoản mới
                                    </button>
                                </div>

                                <hr className="my-3" />
                                <div className="d-grid gap-2">
                                    <button
                                        type="button"
                                        className="social-btn google"
                                        disabled={loading}
                                        onClick={() => handleSocialSignIn('google')}
                                    >
                                        <i className="fab fa-google text-danger" />
                                        Đăng nhập với Google
                                    </button>
                                    <button
                                        type="button"
                                        className="social-btn facebook"
                                        disabled={loading}
                                        onClick={() => handleSocialSignIn('facebook')}
                                    >
                                        <i className="fab fa-facebook-f" />
                                        Đăng nhập với Facebook
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <form onSubmit={handleSaveUser}>
                                <h4 className="mb-4 fw-bold">Đăng ký tài khoản</h4>
                                <div className="form-group">
                                    <label htmlFor="signupName">Họ và tên</label>
                                    <input
                                        id="signupName"
                                        type="text"
                                        name="lastName"
                                        className="form-control"
                                        value={inputValues.lastName}
                                        onChange={handleOnChange}
                                        placeholder="Nguyễn Văn A"
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="signupEmail">Địa chỉ email</label>
                                    <input
                                        id="signupEmail"
                                        type="email"
                                        name="email"
                                        className="form-control"
                                        value={inputValues.email}
                                        onChange={handleOnChange}
                                        placeholder="example@email.com"
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="signupPhone">Số điện thoại</label>
                                    <input
                                        id="signupPhone"
                                        type="tel"
                                        name="phonenumber"
                                        className="form-control"
                                        value={inputValues.phonenumber}
                                        onChange={handleOnChange}
                                        placeholder="09xxxxxxxx"
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="signupPassword">Mật khẩu</label>
                                    <input
                                        id="signupPassword"
                                        type="password"
                                        name="password"
                                        className="form-control"
                                        value={inputValues.password}
                                        onChange={handleOnChange}
                                        placeholder="Tối thiểu 6 ký tự"
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="signupPasswordCon">Xác nhận mật khẩu</label>
                                    <input
                                        id="signupPasswordCon"
                                        type="password"
                                        name="passwordCon"
                                        className="form-control"
                                        value={inputValues.passwordCon}
                                        onChange={handleOnChange}
                                        placeholder="Nhập lại mật khẩu"
                                        required
                                    />
                                </div>
                                <div className="d-flex align-items-center justify-content-between mt-4">
                                    <button
                                        type="submit"
                                        className="btn-submit-auth"
                                        disabled={loading}
                                    >
                                        {loading ? 'Đang xử lý...' : 'Đăng ký'}
                                    </button>
                                    <button
                                        type="button"
                                        className="switch-link"
                                        onClick={() => setIsSignup(false)}
                                    >
                                        Tôi đã có tài khoản
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LoginWebPage;
