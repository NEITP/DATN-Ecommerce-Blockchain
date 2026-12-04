import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
    createNewBannerService,
    getDetailBannerByIdService,
    updateBannerService,
    uploadImageService,
} from '../../../services/userService';
import { resolveImageUrl } from '../../../utils/CommonUtils';
import ImageLightbox from '../../../components/common/ImageLightbox';
import './AddBanner.scss';

const AddBanner = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);
    const [uploading, setUploading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [inputValues, setInputValues] = useState({ name: '', description: '', image: '' });

    useEffect(() => {
        if (!id) return;
        getDetailBannerByIdService(id).then((res) => {
            if (res && res.errCode === 0 && res.data) {
                setInputValues({
                    name: res.data.name || '',
                    description: res.data.description || '',
                    image: res.data.image || '',
                });
            }
        });
    }, [id]);

    const handleImageChange = async (e) => {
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
                toast.success('Tải ảnh thành công');
            } else {
                toast.error(res?.errMessage || 'Tải ảnh thất bại');
            }
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const res = isEdit
            ? await updateBannerService({ ...inputValues, id })
            : await createNewBannerService(inputValues);
        if (res && res.errCode === 0) {
            toast.success(isEdit ? 'Cập nhật băng rôn thành công' : 'Thêm băng rôn thành công');
            navigate('/admin/list-banner');
        } else {
            toast.error(res?.errMessage || 'Lưu thất bại');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Quản lý băng rôn</h1>
            <div className="card mb-4">
                <div className="card-header">{isEdit ? 'Cập nhật băng rôn' : 'Thêm mới băng rôn'}</div>
                <div className="card-body">
                    <form onSubmit={handleSubmit}>
                        <div className="row g-3">
                            <div className="col-md-6">
                                <label htmlFor="bannerName" className="form-label">Tên băng rôn</label>
                                <input
                                    id="bannerName"
                                    type="text"
                                    value={inputValues.name}
                                    onChange={(e) => setInputValues((p) => ({ ...p, name: e.target.value }))}
                                    className="form-control"
                                    required
                                />
                            </div>
                            <div className="col-md-6">
                                <label htmlFor="bannerImg" className="form-label">Hình ảnh (tối đa 5MB)</label>
                                <input
                                    id="bannerImg"
                                    type="file"
                                    accept="image/*"
                                    className="form-control"
                                    onChange={handleImageChange}
                                    disabled={uploading}
                                />
                            </div>
                            <div className="col-12">
                                <label htmlFor="bannerDesc" className="form-label">Mô tả</label>
                                <textarea
                                    id="bannerDesc"
                                    rows={3}
                                    value={inputValues.description}
                                    onChange={(e) => setInputValues((p) => ({ ...p, description: e.target.value }))}
                                    className="form-control"
                                />
                            </div>
                            {inputValues.image && (
                                <div className="col-12">
                                    <img
                                        src={resolveImageUrl(inputValues.image)}
                                        alt="Banner preview"
                                        style={{ maxHeight: '220px', cursor: 'pointer', borderRadius: '6px' }}
                                        onClick={() => setIsOpen(true)}
                                    />
                                </div>
                            )}
                        </div>
                        <button type="submit" className="btn btn-primary mt-3" disabled={uploading}>
                            {uploading ? 'Đang tải ảnh...' : 'Lưu thông tin'}
                        </button>
                    </form>
                </div>
            </div>
            {isOpen && inputValues.image && (
                <ImageLightbox mainSrc={inputValues.image} onCloseRequest={() => setIsOpen(false)} />
            )}
        </div>
    );
};

export default AddBanner;
