import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { CreateNewProductDetailService, uploadImageService } from '../../../../services/userService';
import { useFetchAllcode } from '../../../customize/fetch';
import { resolveImageUrl } from '../../../../utils/CommonUtils';
import ImageLightbox from '../../../../components/common/ImageLightbox';

const AddProductDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { data: dataSize } = useFetchAllcode('SIZE');
    const [uploading, setUploading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [inputValues, setInputValues] = useState({
        width: '',
        height: '',
        sizeId: '',
        originalPrice: '',
        discountPrice: '',
        image: '',
        weight: '',
        nameDetail: '',
        description: '',
        stock: 0,
    });

    useEffect(() => {
        if (dataSize.length > 0 && !inputValues.sizeId) {
            setInputValues((p) => ({ ...p, sizeId: p.sizeId || dataSize[0].code }));
        }
    }, [dataSize, inputValues.sizeId]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setInputValues((prev) => ({ ...prev, [name]: value }));
    };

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
        const res = await CreateNewProductDetailService({
            ...inputValues,
            id,
            originalPrice: Number(inputValues.originalPrice) || 0,
            discountPrice: Number(inputValues.discountPrice) || 0,
            stock: Number(inputValues.stock) || 0,
        });
        if (res && res.errCode === 0) {
            toast.success('Thêm loại sản phẩm thành công');
            navigate(`/admin/list-product-detail/${id}`);
        } else {
            toast.error(res?.errMessage || 'Thêm thất bại');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Thêm phân loại sản phẩm</h1>
            <div className="card mb-4">
                <div className="card-header">Biến thể mới cho sản phẩm #{id}</div>
                <div className="card-body">
                    <form onSubmit={handleSubmit}>
                        <div className="row g-3">
                            <div className="col-md-4">
                                <label className="form-label">Tên loại / Màu sắc</label>
                                <input name="nameDetail" value={inputValues.nameDetail} onChange={handleChange} className="form-control" required />
                            </div>
                            <div className="col-md-4">
                                <label className="form-label">Giá gốc (VNĐ)</label>
                                <input type="number" min={0} name="originalPrice" value={inputValues.originalPrice} onChange={handleChange} className="form-control" required />
                            </div>
                            <div className="col-md-4">
                                <label className="form-label">Giá khuyến mãi (VNĐ)</label>
                                <input type="number" min={0} name="discountPrice" value={inputValues.discountPrice} onChange={handleChange} className="form-control" required />
                            </div>
                            <div className="col-md-3">
                                <label className="form-label">Kích cỡ</label>
                                <select name="sizeId" value={inputValues.sizeId} onChange={handleChange} className="form-select">
                                    {dataSize.map((s) => <option key={s.code} value={s.code}>{s.value}</option>)}
                                </select>
                            </div>
                            <div className="col-md-3">
                                <label className="form-label">Tồn kho ban đầu</label>
                                <input type="number" min={0} name="stock" value={inputValues.stock} onChange={handleChange} className="form-control" />
                            </div>
                            <div className="col-md-2">
                                <label className="form-label">Chiều rộng</label>
                                <input name="width" value={inputValues.width} onChange={handleChange} className="form-control" />
                            </div>
                            <div className="col-md-2">
                                <label className="form-label">Chiều cao</label>
                                <input name="height" value={inputValues.height} onChange={handleChange} className="form-control" />
                            </div>
                            <div className="col-md-2">
                                <label className="form-label">Khối lượng</label>
                                <input name="weight" value={inputValues.weight} onChange={handleChange} className="form-control" />
                            </div>
                            <div className="col-md-6">
                                <label className="form-label">Hình ảnh (tối đa 5MB)</label>
                                <input type="file" accept="image/*" className="form-control" onChange={handleImageChange} disabled={uploading} />
                            </div>
                            {inputValues.image && (
                                <div className="col-12">
                                    <img
                                        src={resolveImageUrl(inputValues.image)}
                                        alt="Variant preview"
                                        style={{ maxHeight: '160px', cursor: 'pointer', borderRadius: '6px' }}
                                        onClick={() => setIsOpen(true)}
                                    />
                                </div>
                            )}
                            <div className="col-12">
                                <label className="form-label">Mô tả chi tiết</label>
                                <textarea name="description" rows={3} value={inputValues.description} onChange={handleChange} className="form-control" />
                            </div>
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

export default AddProductDetail;
