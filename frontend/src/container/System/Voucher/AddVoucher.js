import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import moment from 'moment';
import DatePicker from '../../../component/input/DatePicker';
import {
    getSelectTypeVoucher,
    createNewVoucherService,
    getDetailVoucherByIdService,
    updateVoucherService,
} from '../../../services/userService';
import CommonUtils from '../../../utils/CommonUtils';

const AddVoucher = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);
    const [dataTypeVoucher, setDataTypeVoucher] = useState([]);
    const [fromDateView, setFromDateView] = useState('');
    const [toDateView, setToDateView] = useState('');
    const [inputValues, setInputValues] = useState({
        fromDate: '',
        toDate: '',
        typeVoucherId: '',
        amount: '',
        codeVoucher: '',
    });

    useEffect(() => {
        const init = async () => {
            const typeRes = await getSelectTypeVoucher();
            if (typeRes && typeRes.errCode === 0 && typeRes.data?.length > 0) {
                setDataTypeVoucher(typeRes.data);
                if (!id) {
                    setInputValues((prev) => ({ ...prev, typeVoucherId: prev.typeVoucherId || typeRes.data[0].id }));
                }
            }
            if (id) {
                const detailRes = await getDetailVoucherByIdService(id);
                if (detailRes && detailRes.errCode === 0 && detailRes.data) {
                    const v = detailRes.data;
                    setInputValues({
                        fromDate: v.fromDate || '',
                        toDate: v.toDate || '',
                        typeVoucherId: v.typeVoucherId || '',
                        amount: v.amount ?? '',
                        codeVoucher: v.codeVoucher || '',
                    });
                    if (v.fromDate) setFromDateView(moment.unix(+v.fromDate / 1000).format('DD/MM/YYYY'));
                    if (v.toDate) setToDateView(moment.unix(+v.toDate / 1000).format('DD/MM/YYYY'));
                }
            }
        };
        init();
    }, [id]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const payload = {
            ...inputValues,
            amount: Number(inputValues.amount) || 0,
        };
        const res = isEdit
            ? await updateVoucherService({ ...payload, id })
            : await createNewVoucherService(payload);
        if (res && res.errCode === 0) {
            toast.success(isEdit ? 'Cập nhật mã voucher thành công' : 'Thêm mã voucher thành công');
            navigate('/admin/list-voucher');
        } else {
            toast.error(res?.errMessage || 'Lưu thất bại');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Quản lý mã voucher</h1>
            <div className="card mb-4">
                <div className="card-header">{isEdit ? 'Cập nhật mã voucher' : 'Thêm mới mã voucher'}</div>
                <div className="card-body">
                    <form onSubmit={handleSubmit}>
                        <div className="row g-3">
                            <div className="col-md-6">
                                <label className="form-label">Ngày bắt đầu</label>
                                <DatePicker
                                    value={fromDateView}
                                    onChange={(dates) => {
                                        const d = dates?.[0];
                                        if (!d) return;
                                        setFromDateView(d);
                                        setInputValues((p) => ({ ...p, fromDate: String(new Date(d).getTime()) }));
                                    }}
                                />
                            </div>
                            <div className="col-md-6">
                                <label className="form-label">Ngày kết thúc</label>
                                <DatePicker
                                    value={toDateView}
                                    onChange={(dates) => {
                                        const d = dates?.[0];
                                        if (!d) return;
                                        setToDateView(d);
                                        setInputValues((p) => ({ ...p, toDate: String(new Date(d).getTime()) }));
                                    }}
                                />
                            </div>
                            <div className="col-md-4">
                                <label htmlFor="voucherType" className="form-label">Loại voucher</label>
                                <select
                                    id="voucherType"
                                    value={inputValues.typeVoucherId}
                                    onChange={(e) => setInputValues((p) => ({ ...p, typeVoucherId: e.target.value }))}
                                    className="form-select"
                                >
                                    {dataTypeVoucher.map((tv) => (
                                        <option key={tv.id} value={tv.id}>
                                            {tv.typeVoucher === 'percent'
                                                ? `Giảm ${tv.value}% (tối đa ${CommonUtils.formatter.format(tv.maxValue || 0)})`
                                                : `Giảm ${CommonUtils.formatter.format(tv.value || 0)}`}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="col-md-4">
                                <label htmlFor="voucherAmount" className="form-label">Số lượng mã</label>
                                <input
                                    id="voucherAmount"
                                    type="number"
                                    min={1}
                                    value={inputValues.amount}
                                    onChange={(e) => setInputValues((p) => ({ ...p, amount: e.target.value }))}
                                    className="form-control"
                                    required
                                />
                            </div>
                            <div className="col-md-4">
                                <label htmlFor="voucherCode" className="form-label">Mã voucher</label>
                                <input
                                    id="voucherCode"
                                    type="text"
                                    value={inputValues.codeVoucher}
                                    onChange={(e) => setInputValues((p) => ({ ...p, codeVoucher: e.target.value }))}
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

export default AddVoucher;
