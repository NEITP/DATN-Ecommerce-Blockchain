import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
    createNewTypeVoucherService,
    getDetailTypeVoucherByIdService,
    updateTypeVoucherService,
} from '../../../services/userService';
import { useFetchAllcode } from '../../customize/fetch';

const AddTypeVoucher = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);
    const { data: dataTypeVoucher } = useFetchAllcode('TYPEVOUCHER');
    const [inputValues, setInputValues] = useState({
        typeVoucher: '',
        value: '',
        maxValue: '',
        minValue: '',
    });

    useEffect(() => {
        if (!isEdit && dataTypeVoucher.length > 0 && !inputValues.typeVoucher) {
            setInputValues((prev) => ({ ...prev, typeVoucher: prev.typeVoucher || dataTypeVoucher[0].code }));
        }
    }, [dataTypeVoucher, isEdit, inputValues.typeVoucher]);

    useEffect(() => {
        if (!id) return;
        getDetailTypeVoucherByIdService(id).then((res) => {
            if (res && res.errCode === 0 && res.data) {
                setInputValues({
                    typeVoucher: res.data.typeVoucher || '',
                    value: res.data.value ?? '',
                    maxValue: res.data.maxValue ?? '',
                    minValue: res.data.minValue ?? '',
                });
            }
        });
    }, [id]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const payload = {
            typeVoucher: inputValues.typeVoucher,
            value: Number(inputValues.value) || 0,
            maxValue: Number(inputValues.maxValue) || 0,
            minValue: Number(inputValues.minValue) || 0,
        };
        const res = isEdit
            ? await updateTypeVoucherService({ ...payload, id })
            : await createNewTypeVoucherService(payload);
        if (res && res.errCode === 0) {
            toast.success(isEdit ? 'Cập nhật loại voucher thành công' : 'Thêm loại voucher thành công');
            navigate('/admin/list-typevoucher');
        } else {
            toast.error(res?.errMessage || 'Lưu thất bại');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Quản lý loại voucher</h1>
            <div className="card mb-4">
                <div className="card-header">{isEdit ? 'Cập nhật loại voucher' : 'Thêm mới loại voucher'}</div>
                <div className="card-body">
                    <form onSubmit={handleSubmit}>
                        <div className="row g-3">
                            <div className="col-md-6">
                                <label htmlFor="tvType" className="form-label">Loại voucher</label>
                                <select
                                    id="tvType"
                                    value={inputValues.typeVoucher}
                                    onChange={(e) => setInputValues((p) => ({ ...p, typeVoucher: e.target.value }))}
                                    className="form-select"
                                >
                                    {dataTypeVoucher.map((item) => (
                                        <option key={item.code} value={item.code}>{item.value}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="col-md-6">
                                <label htmlFor="tvVal" className="form-label">Giá trị giảm (% hoặc VNĐ)</label>
                                <input id="tvVal" type="number" min={0} value={inputValues.value} onChange={(e) => setInputValues((p) => ({ ...p, value: e.target.value }))} className="form-control" required />
                            </div>
                            <div className="col-md-6">
                                <label htmlFor="tvMin" className="form-label">Giá trị đơn tối thiểu (VNĐ)</label>
                                <input id="tvMin" type="number" min={0} value={inputValues.minValue} onChange={(e) => setInputValues((p) => ({ ...p, minValue: e.target.value }))} className="form-control" required />
                            </div>
                            <div className="col-md-6">
                                <label htmlFor="tvMax" className="form-label">Giá trị giảm tối đa (VNĐ)</label>
                                <input id="tvMax" type="number" min={0} value={inputValues.maxValue} onChange={(e) => setInputValues((p) => ({ ...p, maxValue: e.target.value }))} className="form-control" required />
                            </div>
                        </div>
                        <button type="submit" className="btn btn-primary mt-3">Lưu thông tin</button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default AddTypeVoucher;
