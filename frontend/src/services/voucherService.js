import axios from '../axios';

export const createNewTypeVoucherService = (data) => {
    return axios.post('/api/create-new-typevoucher', data);
};

export const updateTypeVoucherService = (data) => {
    return axios.put('/api/update-typevoucher', data);
};

export const deleteTypeVoucherService = (data) => {
    return axios.delete('/api/delete-typevoucher', data);
};

export const getDetailTypeVoucherByIdService = (id) => {
    return axios.get('/api/get-detail-typevoucher', { params: { id } });
};

export const getAllTypeVoucher = (data = {}) => {
    return axios.get('/api/get-all-typevoucher', {
        params: {
            limit: data.limit ?? '',
            offset: data.offset ?? '',
        },
    });
};

export const getSelectTypeVoucher = () => {
    return axios.get('/api/get-select-typevoucher');
};

export const createNewVoucherService = (data) => {
    return axios.post('/api/create-new-voucher', data);
};

export const updateVoucherService = (data) => {
    return axios.put('/api/update-voucher', data);
};

export const deleteVoucherService = (data) => {
    return axios.delete('/api/delete-voucher', data);
};

export const getDetailVoucherByIdService = (id) => {
    return axios.get('/api/get-detail-voucher', { params: { id } });
};

export const getAllVoucher = (data = {}) => {
    return axios.get('/api/get-all-voucher', {
        params: {
            limit: data.limit ?? '',
            offset: data.offset ?? '',
        },
    });
};

export const saveUserVoucherService = (data) => {
    return axios.post('/api/save-user-voucher', data);
};

export const getAllVoucherByUserIdService = (data = {}) => {
    return axios.get('/api/get-all-voucher-by-userid', {
        params: {
            limit: data.limit ?? '',
            offset: data.offset ?? '',
            id: data.id ?? '',
        },
    });
};
