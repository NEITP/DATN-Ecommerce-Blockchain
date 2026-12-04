import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import moment from 'moment';
import DatePicker from '../../../component/input/DatePicker';
import { createNewUser, getDetailUserById, UpdateUserService } from '../../../services/userService';
import { useFetchAllcode } from '../../customize/fetch';

const Adduser = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);

    const { data: dataGender } = useFetchAllcode('GENDER');
    const { data: dataRole } = useFetchAllcode('ROLE');

    const [birthday, setBirthday] = useState('');
    const [inputValues, setInputValues] = useState({
        email: '',
        password: '',
        firstName: '',
        lastName: '',
        address: '',
        phonenumber: '',
        genderId: '',
        roleId: '',
        dob: '',
    });

    useEffect(() => {
        if (!isEdit && dataGender.length > 0 && !inputValues.genderId) {
            setInputValues((prev) => ({
                ...prev,
                genderId: prev.genderId || dataGender[0].code,
            }));
        }
    }, [dataGender, isEdit, inputValues.genderId]);

    useEffect(() => {
        if (!isEdit && dataRole.length > 0 && !inputValues.roleId) {
            setInputValues((prev) => ({
                ...prev,
                roleId: prev.roleId || dataRole[0].code,
            }));
        }
    }, [dataRole, isEdit, inputValues.roleId]);

    useEffect(() => {
        if (!id) return;
        const fetchUser = async () => {
            const res = await getDetailUserById(id);
            if (res && res.errCode === 0 && res.data) {
                const u = res.data;
                setInputValues({
                    email: u.email || '',
                    password: '',
                    firstName: u.firstName || '',
                    lastName: u.lastName || '',
                    address: u.address || '',
                    phonenumber: u.phonenumber || '',
                    genderId: u.genderId || '',
                    roleId: u.roleId || '',
                    dob: u.dob || '',
                });
                if (u.dob) {
                    setBirthday(moment.unix(+u.dob / 1000).format('DD/MM/YYYY'));
                }
            }
        };
        fetchUser();
    }, [id]);

    const handleOnChange = (e) => {
        const { name, value } = e.target;
        setInputValues((prev) => ({ ...prev, [name]: value }));
    };

    const handleDateChange = (dates) => {
        const date = dates?.[0];
        if (!date) return;
        setBirthday(date);
        setInputValues((prev) => ({ ...prev, dob: String(new Date(date).getTime()) }));
    };

    const handleSaveUser = async (e) => {
        e.preventDefault();
        if (!isEdit) {
            if (!inputValues.email || !inputValues.password || !inputValues.lastName) {
                toast.error('Vui lòng nhập đầy đủ Email, Mật khẩu và Tên');
                return;
            }
            const res = await createNewUser(inputValues);
            if (res && res.errCode === 0) {
                toast.success('Thêm mới người dùng thành công');
                navigate('/admin/list-user');
            } else {
                toast.error(res?.errMessage || 'Thêm người dùng thất bại');
            }
        } else {
            const res = await UpdateUserService({
                id,
                firstName: inputValues.firstName,
                lastName: inputValues.lastName,
                address: inputValues.address,
                roleId: inputValues.roleId,
                genderId: inputValues.genderId,
                phonenumber: inputValues.phonenumber,
                dob: inputValues.dob,
            });
            if (res && res.errCode === 0) {
                toast.success('Cập nhật người dùng thành công');
                navigate('/admin/list-user');
            } else {
                toast.error(res?.errMessage || 'Cập nhật thất bại');
            }
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Quản lý người dùng</h1>
            <div className="card mb-4">
                <div className="card-header">
                    <i className="fas fa-user me-1" />
                    {isEdit ? 'Cập nhật thông tin người dùng' : 'Thêm mới người dùng'}
                </div>
                <div className="card-body">
                    <form onSubmit={handleSaveUser}>
                        <div className="row g-3">
                            <div className="col-md-6">
                                <label htmlFor="userEmail" className="form-label">Email</label>
                                <input
                                    id="userEmail"
                                    type="email"
                                    name="email"
                                    disabled={isEdit}
                                    value={inputValues.email}
                                    onChange={handleOnChange}
                                    className="form-control"
                                    required
                                />
                            </div>
                            <div className="col-md-6">
                                <label htmlFor="userPassword" className="form-label">Mật khẩu</label>
                                <input
                                    id="userPassword"
                                    type="password"
                                    name="password"
                                    disabled={isEdit}
                                    value={inputValues.password}
                                    onChange={handleOnChange}
                                    className="form-control"
                                    minLength={6}
                                    required={!isEdit}
                                />
                            </div>
                            <div className="col-md-4">
                                <label htmlFor="userFirstName" className="form-label">Họ</label>
                                <input
                                    id="userFirstName"
                                    type="text"
                                    name="firstName"
                                    value={inputValues.firstName}
                                    onChange={handleOnChange}
                                    className="form-control"
                                />
                            </div>
                            <div className="col-md-4">
                                <label htmlFor="userLastName" className="form-label">Tên</label>
                                <input
                                    id="userLastName"
                                    type="text"
                                    name="lastName"
                                    value={inputValues.lastName}
                                    onChange={handleOnChange}
                                    className="form-control"
                                    required
                                />
                            </div>
                            <div className="col-md-4">
                                <label htmlFor="userPhone" className="form-label">Số điện thoại</label>
                                <input
                                    id="userPhone"
                                    type="text"
                                    name="phonenumber"
                                    value={inputValues.phonenumber}
                                    onChange={handleOnChange}
                                    className="form-control"
                                />
                            </div>
                            <div className="col-12">
                                <label htmlFor="userAddress" className="form-label">Địa chỉ</label>
                                <input
                                    id="userAddress"
                                    type="text"
                                    name="address"
                                    value={inputValues.address}
                                    onChange={handleOnChange}
                                    className="form-control"
                                />
                            </div>
                            <div className="col-md-4">
                                <label className="form-label">Ngày sinh</label>
                                <DatePicker value={birthday} onChange={handleDateChange} />
                            </div>
                            <div className="col-md-4">
                                <label htmlFor="userGender" className="form-label">Giới tính</label>
                                <select
                                    id="userGender"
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
                            <div className="col-md-4">
                                <label htmlFor="userRole" className="form-label">Quyền</label>
                                <select
                                    id="userRole"
                                    name="roleId"
                                    value={inputValues.roleId}
                                    onChange={handleOnChange}
                                    className="form-select"
                                >
                                    {dataRole.map((r) => (
                                        <option key={r.code} value={r.code}>{r.value}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <button type="submit" className="btn btn-primary mt-4">
                            Lưu thông tin
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Adduser;
