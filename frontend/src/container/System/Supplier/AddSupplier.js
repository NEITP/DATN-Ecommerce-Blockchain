import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { createNewSupplierService, getDetailSupplierByIdService, updateSupplierService } from '../../../services/userService';

const AddSupplier = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);
    const [inputValues, setInputValues] = useState({ name: '', address: '', phonenumber: '', email: '' });

    useEffect(() => {
        if (!id) return;
        getDetailSupplierByIdService(id).then((res) => {
            if (res && res.errCode === 0 && res.data) {
                setInputValues({
                    name: res.data.name || '',
                    address: res.data.address || '',
                    phonenumber: res.data.phonenumber || '',
                    email: res.data.email || '',
                });
            }
        });
    }, [id]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const res = isEdit
            ? await updateSupplierService({ ...inputValues, id })
            : await createNewSupplierService(inputValues);
        if (res && res.errCode === 0) {
            toast.success(isEdit ? 'Cập nhật nhà cung cấp thành công' : 'Thêm nhà cung cấp thành công');
            navigate('/admin/list-supplier');
        } else {
            toast.error(res?.errMessage || 'Lưu thất bại');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Quản lý nhà cung cấp</h1>
            <div className="card mb-4">
                <div className="card-header">{isEdit ? 'Cập nhật nhà cung cấp' : 'Thêm mới nhà cung cấp'}</div>
                <div className="card-body">
                    <form onSubmit={handleSubmit}>
                        <div className="row g-3">
                            <div className="col-md-6">
                                <label htmlFor="supName" className="form-label">Tên nhà cung cấp</label>
                                <input id="supName" type="text" value={inputValues.name} onChange={(e) => setInputValues((p) => ({ ...p, name: e.target.value }))} className="form-control" required />
                            </div>
                            <div className="col-md-6">
                                <label htmlFor="supEmail" className="form-label">Email</label>
                                <input id="supEmail" type="email" value={inputValues.email} onChange={(e) => setInputValues((p) => ({ ...p, email: e.target.value }))} className="form-control" />
                            </div>
                            <div className="col-md-6">
                                <label htmlFor="supPhone" className="form-label">Số điện thoại</label>
                                <input id="supPhone" type="text" value={inputValues.phonenumber} onChange={(e) => setInputValues((p) => ({ ...p, phonenumber: e.target.value }))} className="form-control" />
                            </div>
                            <div className="col-md-6">
                                <label htmlFor="supAddr" className="form-label">Địa chỉ</label>
                                <input id="supAddr" type="text" value={inputValues.address} onChange={(e) => setInputValues((p) => ({ ...p, address: e.target.value }))} className="form-control" />
                            </div>
                        </div>
                        <button type="submit" className="btn btn-primary mt-3">Lưu thông tin</button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default AddSupplier;
