import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { getDetailProductByIdService, UpdateProductService } from '../../../services/userService';
import { useFetchAllcode } from '../../customize/fetch';
import MarkdownEditor from '../../../components/common/MarkdownEditor';

const EditProduct = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { data: dataBrand } = useFetchAllcode('BRAND');
    const { data: dataCategory } = useFetchAllcode('CATEGORY');
    const [inputValues, setInputValues] = useState({
        brandId: '',
        categoryId: '',
        name: '',
        contentHTML: '',
        contentMarkdown: '',
        madeby: '',
        material: '',
    });

    useEffect(() => {
        if (!id) return;
        getDetailProductByIdService(id).then((res) => {
            if (res && res.errCode === 0 && res.data) {
                setInputValues({
                    brandId: res.data.brandId || '',
                    categoryId: res.data.categoryId || '',
                    name: res.data.name || '',
                    contentHTML: res.data.contentHTML || '',
                    contentMarkdown: res.data.contentMarkdown || '',
                    madeby: res.data.madeby || '',
                    material: res.data.material || '',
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
        const res = await UpdateProductService({ ...inputValues, id });
        if (res && res.errCode === 0) {
            toast.success('Cập nhật sản phẩm thành công');
            navigate('/admin/list-product');
        } else {
            toast.error(res?.errMessage || 'Cập nhật thất bại');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Cập nhật sản phẩm</h1>
            <div className="card mb-4">
                <div className="card-header">Chỉnh sửa thông tin sản phẩm #{id}</div>
                <div className="card-body">
                    <form onSubmit={handleSubmit}>
                        <div className="row g-3">
                            <div className="col-md-4">
                                <label htmlFor="editProdName" className="form-label">Tên sản phẩm</label>
                                <input id="editProdName" name="name" value={inputValues.name} onChange={handleChange} className="form-control" required />
                            </div>
                            <div className="col-md-4">
                                <label htmlFor="editProdMat" className="form-label">Chất liệu</label>
                                <input id="editProdMat" name="material" value={inputValues.material} onChange={handleChange} className="form-control" />
                            </div>
                            <div className="col-md-4">
                                <label htmlFor="editProdMade" className="form-label">Xuất xứ</label>
                                <input id="editProdMade" name="madeby" value={inputValues.madeby} onChange={handleChange} className="form-control" />
                            </div>
                            <div className="col-md-6">
                                <label htmlFor="editProdCat" className="form-label">Danh mục</label>
                                <select id="editProdCat" name="categoryId" value={inputValues.categoryId} onChange={handleChange} className="form-select">
                                    {dataCategory.map((c) => <option key={c.code} value={c.code}>{c.value}</option>)}
                                </select>
                            </div>
                            <div className="col-md-6">
                                <label htmlFor="editProdBrand" className="form-label">Nhãn hàng</label>
                                <select id="editProdBrand" name="brandId" value={inputValues.brandId} onChange={handleChange} className="form-select">
                                    {dataBrand.map((b) => <option key={b.code} value={b.code}>{b.value}</option>)}
                                </select>
                            </div>
                            <div className="col-12">
                                <label className="form-label">Mô tả sản phẩm</label>
                                <MarkdownEditor
                                    value={inputValues.contentMarkdown}
                                    onChange={({ text, html }) =>
                                        setInputValues((p) => ({ ...p, contentMarkdown: text, contentHTML: html }))
                                    }
                                />
                            </div>
                        </div>
                        <button type="submit" className="btn btn-primary mt-3">Lưu thay đổi</button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default EditProduct;
