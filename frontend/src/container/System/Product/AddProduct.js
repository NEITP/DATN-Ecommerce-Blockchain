import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { CreateNewProduct, uploadImageService } from '../../../services/userService';
import { useFetchAllcode } from '../../customize/fetch';
import { resolveImageUrl } from '../../../utils/CommonUtils';
import MarkdownEditor from '../../../components/common/MarkdownEditor';
import ImageLightbox from '../../../components/common/ImageLightbox';
import './AddProduct.scss';

const AddProduct = () => {
    const navigate = useNavigate();
    const { data: dataBrand } = useFetchAllcode('BRAND');
    const { data: dataCategory } = useFetchAllcode('CATEGORY');
    const { data: dataSize } = useFetchAllcode('SIZE');

    const [uploading, setUploading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [inputValues, setInputValues] = useState({
        brandId: '',
        categoryId: '',
        name: '',
        contentHTML: '',
        contentMarkdown: '',
        madeby: '',
        material: '',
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
        if (dataBrand.length > 0 && !inputValues.brandId) {
            setInputValues((p) => ({ ...p, brandId: p.brandId || dataBrand[0].code }));
        }
    }, [dataBrand, inputValues.brandId]);

    useEffect(() => {
        if (dataCategory.length > 0 && !inputValues.categoryId) {
            setInputValues((p) => ({ ...p, categoryId: p.categoryId || dataCategory[0].code }));
        }
    }, [dataCategory, inputValues.categoryId]);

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
        const res = await CreateNewProduct({
            ...inputValues,
            originalPrice: Number(inputValues.originalPrice) || 0,
            discountPrice: Number(inputValues.discountPrice) || 0,
            stock: Number(inputValues.stock) || 0,
        });
        if (res && res.errCode === 0) {
            toast.success('Tạo mới sản phẩm thành công');
            setInputValues((prev) => ({
                ...prev,
                name: '',
                contentHTML: '',
                contentMarkdown: '',
                madeby: '',
                material: '',
                width: '',
                height: '',
                weight: '',
                originalPrice: '',
                discountPrice: '',
                image: '',
                nameDetail: '',
                description: '',
                stock: 0,
            }));
            navigate('/admin/list-product');
        } else {
            toast.error(res?.errMessage || 'Tạo sản phẩm thất bại');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Quản lý sản phẩm</h1>
            <div className="card mb-4">
                <div className="card-header">Thêm mới sản phẩm</div>
                <div className="card-body">
                    <form onSubmit={handleSubmit}>
                        <div className="row g-3">
                            <div className="col-md-4">
                                <label htmlFor="prodName" className="form-label">Tên sản phẩm</label>
                                <input id="prodName" name="name" value={inputValues.name} onChange={handleChange} className="form-control" required />
                            </div>
                            <div className="col-md-4">
                                <label htmlFor="prodMaterial" className="form-label">Chất liệu</label>
                                <input id="prodMaterial" name="material" value={inputValues.material} onChange={handleChange} className="form-control" />
                            </div>
                            <div className="col-md-4">
                                <label htmlFor="prodMadeby" className="form-label">Xuất xứ</label>
                                <input id="prodMadeby" name="madeby" value={inputValues.madeby} onChange={handleChange} className="form-control" />
                            </div>
                            <div className="col-md-4">
                                <label htmlFor="prodCategory" className="form-label">Danh mục</label>
                                <select id="prodCategory" name="categoryId" value={inputValues.categoryId} onChange={handleChange} className="form-select">
                                    {dataCategory.map((c) => <option key={c.code} value={c.code}>{c.value}</option>)}
                                </select>
                            </div>
                            <div className="col-md-4">
                                <label htmlFor="prodBrand" className="form-label">Nhãn hàng</label>
                                <select id="prodBrand" name="brandId" value={inputValues.brandId} onChange={handleChange} className="form-select">
                                    {dataBrand.map((b) => <option key={b.code} value={b.code}>{b.value}</option>)}
                                </select>
                            </div>
                            <div className="col-md-4">
                                <label htmlFor="prodDetailName" className="form-label">Tên loại / Màu sắc</label>
                                <input id="prodDetailName" name="nameDetail" value={inputValues.nameDetail} onChange={handleChange} className="form-control" required />
                            </div>
                            <div className="col-md-3">
                                <label htmlFor="prodOrigPrice" className="form-label">Giá gốc (VNĐ)</label>
                                <input id="prodOrigPrice" type="number" min={0} name="originalPrice" value={inputValues.originalPrice} onChange={handleChange} className="form-control" required />
                            </div>
                            <div className="col-md-3">
                                <label htmlFor="prodDiscPrice" className="form-label">Giá khuyến mãi (VNĐ)</label>
                                <input id="prodDiscPrice" type="number" min={0} name="discountPrice" value={inputValues.discountPrice} onChange={handleChange} className="form-control" required />
                            </div>
                            <div className="col-md-3">
                                <label htmlFor="prodSize" className="form-label">Kích cỡ ban đầu</label>
                                <select id="prodSize" name="sizeId" value={inputValues.sizeId} onChange={handleChange} className="form-select">
                                    {dataSize.map((s) => <option key={s.code} value={s.code}>{s.value}</option>)}
                                </select>
                            </div>
                            <div className="col-md-3">
                                <label htmlFor="prodStock" className="form-label">Tồn kho ban đầu</label>
                                <input id="prodStock" type="number" min={0} name="stock" value={inputValues.stock} onChange={handleChange} className="form-control" />
                            </div>
                            <div className="col-md-3">
                                <label htmlFor="prodWidth" className="form-label">Chiều rộng</label>
                                <input id="prodWidth" name="width" value={inputValues.width} onChange={handleChange} className="form-control" />
                            </div>
                            <div className="col-md-3">
                                <label htmlFor="prodHeight" className="form-label">Chiều cao</label>
                                <input id="prodHeight" name="height" value={inputValues.height} onChange={handleChange} className="form-control" />
                            </div>
                            <div className="col-md-3">
                                <label htmlFor="prodWeight" className="form-label">Khối lượng</label>
                                <input id="prodWeight" name="weight" value={inputValues.weight} onChange={handleChange} className="form-control" />
                            </div>
                            <div className="col-md-3">
                                <label htmlFor="prodImg" className="form-label">Hình ảnh (tối đa 5MB)</label>
                                <input id="prodImg" type="file" accept="image/*" className="form-control" onChange={handleImageChange} disabled={uploading} />
                            </div>
                            {inputValues.image && (
                                <div className="col-12">
                                    <img
                                        src={resolveImageUrl(inputValues.image)}
                                        alt="Product preview"
                                        style={{ maxHeight: '180px', cursor: 'pointer', borderRadius: '6px' }}
                                        onClick={() => setIsOpen(true)}
                                    />
                                </div>
                            )}
                            <div className="col-12">
                                <label htmlFor="prodShortDesc" className="form-label">Mô tả ngắn biến thể</label>
                                <textarea id="prodShortDesc" name="description" rows={2} value={inputValues.description} onChange={handleChange} className="form-control" />
                            </div>
                            <div className="col-12">
                                <label className="form-label">Mô tả chi tiết sản phẩm</label>
                                <MarkdownEditor
                                    value={inputValues.contentMarkdown}
                                    onChange={({ text, html }) =>
                                        setInputValues((p) => ({ ...p, contentMarkdown: text, contentHTML: html }))
                                    }
                                />
                            </div>
                        </div>
                        <button type="submit" className="btn btn-primary mt-3" disabled={uploading}>
                            {uploading ? 'Đang tải ảnh...' : 'Lưu sản phẩm'}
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

export default AddProduct;
