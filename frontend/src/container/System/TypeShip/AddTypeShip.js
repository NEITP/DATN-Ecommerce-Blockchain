import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { createNewTypeShipService, getDetailTypeShipByIdService, updateTypeShipService } from '../../../services/userService';

const AddTypeShip = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);
    const [inputValues, setInputValues] = useState({ type: '', price: '' });

    useEffect(() => {
        if (!id) return;
        getDetailTypeShipByIdService(id).then((res) => {
            if (res && res.errCode === 0 && res.data) {
                setInputValues({ type: res.data.type || '', price: res.data.price ?? '' });
            }
        });
    }, [id]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const payload = { type: inputValues.type, price: Number(inputValues.price) || 0 };
        const res = isEdit
            ? await updateTypeShipService({ ...payload, id })
            : await createNewTypeShipService(payload);
        if (res && res.errCode === 0) {
            toast.success(isEdit ? 'Cập nhật loại giao hàng thành công' : 'Thêm loại giao hàng thành công');
            navigate('/admin/list-typeship');
        } else {
            toast.error(res?.errMessage || 'Lưu thất bại');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Quản lý loại giao hàng</h1>
            <div className="card mb-4">
                <div className="card-header">{isEdit ? 'Cập nhật loại giao hàng' : 'Thêm mới loại giao hàng'}</div>
                <div className="card-body">
                    <form onSubmit={handleSubmit}>
                        <div className="row g-3">
                            <div className="col-md-6">
                                <label htmlFor="shipType" className="form-label">Tên loại giao hàng</label>
                                <input
                                    id="shipType"
                                    type="text"
                                    value={inputValues.type}
                                    onChange={(e) => setInputValues((p) => ({ ...p, type: e.target.value }))}
                                    className="form-control"
                                    required
                                />
                            </div>
                            <div className="col-md-6">
                                <label htmlFor="shipPrice" className="form-label">Giá tiền (VNĐ)</label>
                                <input
                                    id="shipPrice"
                                    type="number"
                                    min={0}
                                    value={inputValues.price}
                                    onChange={(e) => setInputValues((p) => ({ ...p, price: e.target.value }))}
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

export default AddTypeShip;
