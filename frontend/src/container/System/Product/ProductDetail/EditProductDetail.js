import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { getProductDetailByIdService, UpdateProductDetailService } from '../../../../services/userService';

const EditProductDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [inputValues, setInputValues] = useState({
        originalPrice: '',
        discountPrice: '',
        nameDetail: '',
        description: '',
    });

    useEffect(() => {
        if (!id) return;
        getProductDetailByIdService(id).then((res) => {
            if (res && res.errCode === 0 && res.data) {
                setInputValues({
                    originalPrice: res.data.originalPrice ?? '',
                    discountPrice: res.data.discountPrice ?? '',
                    nameDetail: res.data.nameDetail || '',
                    description: res.data.description || '',
                });
            }
        });
    }, [id]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setInputValues((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const res = await UpdateProductDetailService({
            id,
            nameDetail: inputValues.nameDetail,
            originalPrice: Number(inputValues.originalPrice) || 0,
            discountPrice: Number(inputValues.discountPrice) || 0,
            description: inputValues.description,
        });
        if (res && res.errCode === 0) {
            toast.success('Cập nhật biến thể thành công');
            navigate(-1);
        } else {
            toast.error(res?.errMessage || 'Cập nhật thất bại');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Cập nhật biến thể sản phẩm</h1>
            <div className="card mb-4">
                <div className="card-header">Chỉnh sửa phân loại #{id}</div>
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
                            <div className="col-12">
                                <label className="form-label">Mô tả chi tiết</label>
                                <textarea name="description" rows={3} value={inputValues.description} onChange={handleChange} className="form-control" />
                            </div>
                        </div>
                        <button type="submit" className="btn btn-primary mt-3">Lưu thay đổi</button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default EditProductDetail;
