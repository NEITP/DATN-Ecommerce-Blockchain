import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { createAllCodeService, getDetailAllcodeById, UpdateAllcodeService } from '../../../services/userService';

const AddCategory = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);
    const [inputValues, setInputValues] = useState({ value: '', code: '' });

    useEffect(() => {
        if (!id) return;
        const load = async () => {
            const res = await getDetailAllcodeById(id);
            if (res && res.errCode === 0 && res.data) {
                setInputValues({ value: res.data.value || '', code: res.data.code || '' });
            }
        };
        load();
    }, [id]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const res = isEdit
            ? await UpdateAllcodeService({ id, value: inputValues.value, code: inputValues.code })
            : await createAllCodeService({ type: 'CATEGORY', value: inputValues.value, code: inputValues.code });
        if (res && res.errCode === 0) {
            toast.success(isEdit ? 'Cập nhật danh mục thành công' : 'Thêm danh mục thành công');
            navigate('/admin/list-category');
        } else {
            toast.error(res?.errMessage || 'Lưu thất bại');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Quản lý danh mục</h1>
            <div className="card mb-4">
                <div className="card-header">{isEdit ? 'Cập nhật danh mục' : 'Thêm mới danh mục'}</div>
                <div className="card-body">
                    <form onSubmit={handleSubmit}>
                        <div className="row g-3">
                            <div className="col-md-6">
                                <label htmlFor="catValue" className="form-label">Tên danh mục</label>
                                <input
                                    id="catValue"
                                    type="text"
                                    value={inputValues.value}
                                    onChange={(e) => setInputValues((p) => ({ ...p, value: e.target.value }))}
                                    className="form-control"
                                    required
                                />
                            </div>
                            <div className="col-md-6">
                                <label htmlFor="catCode" className="form-label">Mã code</label>
                                <input
                                    id="catCode"
                                    type="text"
                                    value={inputValues.code}
                                    onChange={(e) => setInputValues((p) => ({ ...p, code: e.target.value }))}
                                    className="form-control"
                                    required
                                />
                            </div>
                        </div>
                        <button type="submit" className="btn btn-primary mt-3">Lưu thông tin</button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default AddCategory;
