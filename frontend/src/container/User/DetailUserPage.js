import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import moment from 'moment';
import DatePicker from '../../component/input/DatePicker';
import {
    getDetailUserById,
    UpdateUserService,
    handleSendVerifyEmail,
    uploadImageService,
} from '../../services/userService';
import { useFetchAllcode } from '../../container/customize/fetch';
import { resolveAvatarUrl } from '../../utils/CommonUtils';
import ImageLightbox from '../../components/common/ImageLightbox';
import './DetailUserPage.scss';

function DetailUserPage() {
    const { id } = useParams();
    const { data: dataGender } = useFetchAllcode('GENDER');
    const [birthday, setBirthday] = useState('');
    const [isChangeDate, setIsChangeDate] = useState(false);
    const [uploading, setUploading] = useState(false);
    const objectUrlRef = useRef(null);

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
        isActiveEmail: 0,
        imageReview: '',
        isOpen: false,
    });

    useEffect(() => {
        if (dataGender && dataGender.length > 0 && !inputValues.genderId) {
            setInputValues((prev) => (prev.genderId ? prev : { ...prev, genderId: dataGender[0].code }));
        }
    }, [dataGender, inputValues.genderId]);

    useEffect(() => {
        if (!id) return undefined;
        let isMounted = true;
        const fetchUser = async () => {
            const res = await getDetailUserById(id);
            if (isMounted && res && res.errCode === 0 && res.data) {
                const data = res.data;
                setInputValues((prev) => ({
                    ...prev,
                    firstName: data.firstName || '',
                    lastName: data.lastName || '',
                    address: data.address || '',
                    phonenumber: data.phonenumber || '',
                    genderId: data.genderId || prev.genderId || '',
                    roleId: data.roleId || '',
                    email: data.email || '',
                    dob: data.dob || '',
                    image: data.image || '',
                    imageReview: data.image || '',
                    isActiveEmail: data.isActiveEmail ?? 0,
                }));
                if (data.dob) {
                    setBirthday(moment.unix(+data.dob / 1000).format('DD/MM/YYYY'));
                }
            }
        };
        fetchUser();
        return () => {
            isMounted = false;
        };
    }, [id]);

    useEffect(() => {
        return () => {
            if (objectUrlRef.current) {
                URL.revokeObjectURL(objectUrlRef.current);
            }
        };
    }, []);

    const handleOnChange = (event) => {
        const { name, value } = event.target;
        setInputValues((prev) => ({ ...prev, [name]: value }));
    };

    const handleOnChangeDatePicker = (date) => {
        setBirthday(date[0]);
        setIsChangeDate(true);
    };

    const handleSaveInfor = async () => {
        const dobValue =
            isChangeDate && birthday
                ? new Date(birthday).getTime()
                : inputValues.dob;

        const res = await UpdateUserService({
            id,
            firstName: inputValues.firstName,
            lastName: inputValues.lastName,
            address: inputValues.address,
            genderId: inputValues.genderId,
            phonenumber: inputValues.phonenumber,
            dob: dobValue,
            image: inputValues.image,
        });
        if (res && res.errCode === 0) {
            toast.success('Cập nhật thông tin cá nhân thành công');
        } else {
            toast.error(res?.errMessage || 'Cập nhật thất bại');
        }
    };

    const handleSendEmail = async () => {
        const res = await handleSendVerifyEmail({ id });
        if (res && res.errCode === 0) {
            toast.success('Vui lòng kiểm tra email để xác thực!');
        } else {
            toast.error(res?.errMessage || 'Gửi email xác thực thất bại');
        }
    };

    const handleOnChangeImage = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            toast.error('Dung lượng ảnh tối đa là 5MB');
            return;
        }

        if (objectUrlRef.current) {
            URL.revokeObjectURL(objectUrlRef.current);
        }
        const previewUrl = URL.createObjectURL(file);
        objectUrlRef.current = previewUrl;
        setInputValues((prev) => ({ ...prev, imageReview: previewUrl }));

        setUploading(true);
        try {
            const res = await uploadImageService(file);
            if (res && res.errCode === 0 && res.url) {
                setInputValues((prev) => ({ ...prev, image: res.url, imageReview: res.url }));
                toast.success('Tải ảnh đại diện thành công');
            } else {
                toast.error(res?.errMessage || 'Tải ảnh thất bại');
            }
        } finally {
            setUploading(false);
        }
    };

    const displayAvatar = resolveAvatarUrl(inputValues.imageReview || inputValues.image);

    return (
        <div className="container rounded bg-white mt-4 mb-5">
            <div className="row">
                <div className="col-md-4 border-right">
                    <div className="d-flex flex-column align-items-center text-center p-3 py-5">
                        <img
                            onClick={() =>
                                setInputValues((prev) => ({
                                    ...prev,
                                    isOpen: true,
                                    imageReview: displayAvatar,
                                }))
                            }
                            className="rounded-circle mt-3"
                            height="160"
                            width="160"
                            style={{ objectFit: 'cover', cursor: 'pointer' }}
                            src={displayAvatar}
                            alt="Avatar"
                        />
                        <span className="font-weight-bold mt-2">
                            {inputValues.firstName} {inputValues.lastName}
                        </span>
                        <div className="box-email-verify mt-1">
                            <span className="text-black-50 me-1">{inputValues.email}</span>
                            {inputValues.isActiveEmail === 0 && (
                                <i style={{ color: '#dc0707' }} className="fas fa-times-circle" />
                            )}
                            {inputValues.isActiveEmail === 1 && (
                                <i style={{ color: 'green' }} className="fas fa-check-circle" />
                            )}
                        </div>
                        {inputValues.isActiveEmail === 0 && (
                            <span
                                onClick={handleSendEmail}
                                className="text-verify mt-2"
                                style={{ cursor: 'pointer' }}
                            >
                                Xác thực email
                            </span>
                        )}
                    </div>
                </div>

                <div className="col-md-8">
                    <div className="p-3 py-5">
                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <h4>Thông tin cá nhân</h4>
                        </div>
                        <div className="row mt-2">
                            <div className="col-md-6 form-group">
                                <label className="labels">Họ</label>
                                <input
                                    name="firstName"
                                    onChange={handleOnChange}
                                    value={inputValues.firstName}
                                    type="text"
                                    className="form-control"
                                />
                            </div>
                            <div className="col-md-6 form-group">
                                <label className="labels">Tên</label>
                                <input
                                    name="lastName"
                                    onChange={handleOnChange}
                                    value={inputValues.lastName}
                                    type="text"
                                    className="form-control"
                                />
                            </div>
                        </div>
                        <div className="row mt-2">
                            <div className="col-md-12 form-group">
                                <label className="labels">Số điện thoại</label>
                                <input
                                    name="phonenumber"
                                    onChange={handleOnChange}
                                    type="text"
                                    className="form-control"
                                    value={inputValues.phonenumber}
                                />
                            </div>
                            <div className="col-md-12 form-group">
                                <label className="labels">Địa chỉ</label>
                                <input
                                    name="address"
                                    onChange={handleOnChange}
                                    type="text"
                                    className="form-control"
                                    value={inputValues.address}
                                />
                            </div>
                        </div>
                        <div className="row mt-2">
                            <div className="col-md-6 form-group">
                                <label className="labels">Giới tính</label>
                                <select
                                    value={inputValues.genderId}
                                    name="genderId"
                                    onChange={handleOnChange}
                                    className="form-control"
                                >
                                    {dataGender.map((item, index) => (
                                        <option key={item.code || index} value={item.code}>
                                            {item.value}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="col-md-6 form-group">
                                <label className="labels">Ngày sinh</label>
                                <DatePicker
                                    className="form-control"
                                    onChange={handleOnChangeDatePicker}
                                    value={birthday}
                                />
                            </div>
                        </div>
                        <div className="row mt-2">
                            <div className="col-md-6 form-group">
                                <label className="labels d-block">Ảnh đại diện</label>
                                <input
                                    type="file"
                                    id="detailUserPreviewImg"
                                    accept="image/jpeg,image/png,image/webp"
                                    hidden
                                    onChange={handleOnChangeImage}
                                />
                                <label
                                    style={{
                                        backgroundColor: '#eee',
                                        borderRadius: '5px',
                                        padding: '8px 14px',
                                        cursor: 'pointer',
                                    }}
                                    className="label-upload"
                                    htmlFor="detailUserPreviewImg"
                                >
                                    {uploading ? 'Đang tải ảnh...' : 'Tải ảnh'}{' '}
                                    <i className="fas fa-upload ms-1" />
                                </label>
                            </div>
                        </div>
                        <div className="mt-4 text-center">
                            <button
                                onClick={handleSaveInfor}
                                disabled={uploading}
                                className="btn btn-primary profile-button"
                                type="button"
                            >
                                Lưu thông tin
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {inputValues.isOpen && (
                <ImageLightbox
                    mainSrc={inputValues.imageReview || displayAvatar}
                    onCloseRequest={() => setInputValues((prev) => ({ ...prev, isOpen: false }))}
                />
            )}
        </div>
    );
}

export default DetailUserPage;
