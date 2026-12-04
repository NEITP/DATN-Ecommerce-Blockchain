import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import moment from 'moment';
import DatePicker from '../../../component/input/DatePicker';
import {
    getDetailUserById,
    UpdateUserService,
    handleSendVerifyEmail,
    uploadImageService,
} from '../../../services/userService';
import { useFetchAllcode } from '../../customize/fetch';
import { resolveAvatarUrl, safeParseUser } from '../../../utils/CommonUtils';

const Information = () => {
    const { id: paramId } = useParams();
    const currentUser = safeParseUser();
    const targetId = currentUser?.id || paramId;
    const { data: dataGender } = useFetchAllcode('GENDER');

    const [birthday, setBirthday] = useState('');
    const [uploading, setUploading] = useState(false);
    const [inputValues, setInputValues] = useState({
        firstName: '',
        lastName: '',
        address: '',
        phonenumber: '',
        genderId: '',
        dob: '',
        roleId: '',
        email: '',
        image: '',
        isActiveEmail: false,
    });

    useEffect(() => {
        if (!targetId) return;
        const loadUser = async () => {
            const res = await getDetailUserById(targetId);
            if (res && res.errCode === 0 && res.data) {
                const u = res.data;
                setInputValues({
                    firstName: u.firstName || '',
                    lastName: u.lastName || '',
                    address: u.address || '',
                    phonenumber: u.phonenumber || '',
                    genderId: u.genderId || '',
                    dob: u.dob || '',
                    roleId: u.roleId || '',
                    email: u.email || '',
                    image: u.image || '',
                    isActiveEmail: Boolean(u.isActiveEmail),
                });
                if (u.dob) {
                    setBirthday(moment.unix(+u.dob / 1000).format('DD/MM/YYYY'));
                }
            }
        };
        loadUser();
    }, [targetId]);

    const handleOnChange = (e) => {
        const { name, value } = e.target;
        setInputValues((prev) => ({ ...prev, [name]: value }));
    };

    const handleOnChangeImage = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            toast.error('Dung lượng ảnh tối đa 5MB');
            return;
        }
        setUploading(true);
        try {
            const res = await uploadImageService(file);
            if (res && res.errCode === 0 && res.url) {
                setInputValues((prev) => ({ ...prev, image: res.url }));
                toast.success('Tải ảnh đại diện thành công');
            } else {
                toast.error(res?.errMessage || 'Tải ảnh thất bại');
            }
        } finally {
            setUploading(false);
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        const res = await UpdateUserService({
            id: targetId,
            firstName: inputValues.firstName,
            lastName: inputValues.lastName,
            address: inputValues.address,
            genderId: inputValues.genderId,
            phonenumber: inputValues.phonenumber,
            dob: inputValues.dob,
            image: inputValues.image,
        });
        if (res && res.errCode === 0) {
            toast.success('Cập nhật thông tin thành công');
        } else {
            toast.error(res?.errMessage || 'Cập nhật thất bại');
        }
    };

    const handleVerifyEmail = async () => {
        const res = await handleSendVerifyEmail({ id: targetId });
        if (res && res.errCode === 0) {
            toast.success('Đã gửi email xác thực, vui lòng kiểm tra hộp thư');
        } else {
            toast.error(res?.errMessage || 'Gửi email thất bại');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Thông tin cá nhân</h1>
            <div className="card mb-4">
                <div className="card-body">
                    <form onSubmit={handleSave}>
                        <div className="row g-3">
                            <div className="col-md-4 text-center">
                                <img
                                    src={resolveAvatarUrl(inputValues.image)}
                                    alt="Avatar"
                                    className="rounded-circle mb-3 border"
                                    style={{ width: '140px', height: '140px', objectFit: 'cover' }}
                                />
                                <div>
                                    <label htmlFor="adminAvatarInput" className="btn btn-sm btn-outline-primary">
                                        {uploading ? 'Đang tải...' : 'Đổi ảnh đại diện'}
                                    </label>
                                    <input
                                        id="adminAvatarInput"
                                        type="file"
                                        accept="image/*"
                                        hidden
                                        onChange={handleOnChangeImage}
                                    />
                                </div>
                                <div className="mt-3">
                                    <span className={`badge ${inputValues.isActiveEmail ? 'bg-success' : 'bg-warning text-dark'}`}>
                                        {inputValues.isActiveEmail ? 'Email đã xác thực' : 'Email chưa xác thực'}
                                    </span>
                                    {!inputValues.isActiveEmail && (
                                        <div className="mt-2">
                                            <button type="button" className="btn btn-sm btn-link" onClick={handleVerifyEmail}>
                                                Gửi email xác thực
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="col-md-8">
                                <div className="row g-3">
                                    <div className="col-md-6">
                                        <label htmlFor="infoFirstName" className="form-label">Họ</label>
                                        <input
                                            id="infoFirstName"
                                            type="text"
                                            name="firstName"
                                            value={inputValues.firstName}
                                            onChange={handleOnChange}
                                            className="form-control"
                                        />
                                    </div>
                                    <div className="col-md-6">
                                        <label htmlFor="infoLastName" className="form-label">Tên</label>
                                        <input
                                            id="infoLastName"
                                            type="text"
                                            name="lastName"
                                            value={inputValues.lastName}
                                            onChange={handleOnChange}
                                            className="form-control"
                                        />
                                    </div>
                                    <div className="col-md-6">
                                        <label htmlFor="infoPhone" className="form-label">Số điện thoại</label>
                                        <input
                                            id="infoPhone"
                                            type="text"
                                            name="phonenumber"
                                            value={inputValues.phonenumber}
                                            onChange={handleOnChange}
                                            className="form-control"
                                        />
                                    </div>
                                    <div className="col-md-6">
                                        <label htmlFor="infoGender" className="form-label">Giới tính</label>
                                        <select
                                            id="infoGender"
                                            name="genderId"
                                            value={inputValues.genderId}
                                            onChange={handleOnChange}
                                            className="form-select"
                                        >
                                            {dataGender.map((g) => (
                                                <option key={g.code} value={g.code}>{g.value}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="col-md-6">
                                        <label className="form-label">Ngày sinh</label>
                                        <DatePicker
                                            value={birthday}
                                            onChange={(dates) => {
                                                const d = dates?.[0];
                                                if (!d) return;
                                                setBirthday(d);
                                                setInputValues((prev) => ({ ...prev, dob: String(new Date(d).getTime()) }));
                                            }}
                                        />
                                    </div>
                                    <div className="col-md-6">
                                        <label htmlFor="infoEmail" className="form-label">Email</label>
                                        <input
                                            id="infoEmail"
                                            type="email"
                                            value={inputValues.email}
                                            disabled
                                            className="form-control"
                                        />
                                    </div>
                                    <div className="col-12">
                                        <label htmlFor="infoAddress" className="form-label">Địa chỉ</label>
                                        <input
                                            id="infoAddress"
                                            type="text"
                                            name="address"
                                            value={inputValues.address}
                                            onChange={handleOnChange}
                                            className="form-control"
                                        />
                                    </div>
                                </div>
                                <button type="submit" className="btn btn-primary mt-4">
                                    Lưu thay đổi
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Information;
