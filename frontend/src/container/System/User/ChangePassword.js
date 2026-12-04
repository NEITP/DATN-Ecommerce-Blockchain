import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { handleChangePassword } from '../../../services/userService';
import { safeParseUser } from '../../../utils/CommonUtils';
import './ChangePassword.scss';

const ChangePassword = () => {
    const currentUser = safeParseUser();
    const [inputValues, setInputValues] = useState({
        oldpassword: '',
        newpassword: '',
        confirmpassword: '',
    });

    const handleOnChange = (e) => {
        const { name, value } = e.target;
        setInputValues((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!inputValues.oldpassword || !inputValues.newpassword || !inputValues.confirmpassword) {
            toast.error('Vui lòng nhập đầy đủ thông tin');
            return;
        }
        if (inputValues.newpassword.length < 6) {
            toast.error('Mật khẩu mới phải có ít nhất 6 ký tự');
            return;
        }
        if (inputValues.newpassword !== inputValues.confirmpassword) {
            toast.error('Mật khẩu nhập lại không khớp');
            return;
        }

        const res = await handleChangePassword({
            id: currentUser?.id,
            password: inputValues.newpassword,
            oldpassword: inputValues.oldpassword,
        });
        if (res && res.errCode === 0) {
            toast.success('Đổi mật khẩu thành công');
            setInputValues({ oldpassword: '', newpassword: '', confirmpassword: '' });
        } else {
            toast.error(res?.errMessage || 'Đổi mật khẩu thất bại');
        }
    };

    return (
        <div className="container py-4">
            <div className="card mx-auto" style={{ maxWidth: '520px' }}>
                <div className="card-header">
                    <h5 className="mb-0">Đổi mật khẩu</h5>
                </div>
                <div className="card-body">
                    <form onSubmit={handleSubmit}>
                        <div className="mb-3">
                            <label htmlFor="oldPasswordInput" className="form-label">Mật khẩu cũ</label>
                            <input
                                id="oldPasswordInput"
                                type="password"
                                name="oldpassword"
                                value={inputValues.oldpassword}
                                onChange={handleOnChange}
                                className="form-control"
                                required
                            />
                        </div>
                        <div className="mb-3">
                            <label htmlFor="newPasswordInput" className="form-label">Mật khẩu mới</label>
                            <input
                                id="newPasswordInput"
                                type="password"
                                name="newpassword"
                                value={inputValues.newpassword}
                                onChange={handleOnChange}
                                className="form-control"
                                minLength={6}
                                required
                            />
                        </div>
                        <div className="mb-3">
                            <label htmlFor="confirmPasswordInput" className="form-label">Nhập lại mật khẩu mới</label>
                            <input
                                id="confirmPasswordInput"
                                type="password"
                                name="confirmpassword"
                                value={inputValues.confirmpassword}
                                onChange={handleOnChange}
                                className="form-control"
                                minLength={6}
                                required
                            />
                        </div>
                        <button type="submit" className="btn btn-primary">
                            Lưu mật khẩu
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default ChangePassword;
