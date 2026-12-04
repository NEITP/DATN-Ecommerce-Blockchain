import axios from '../axios';

// Shop cart
export const addShopCartService = (data) => {
    return axios.post('/api/add-shopcart', data);
};

export const getAllShopCartByUserIdService = (id) => {
    return axios.get('/api/get-all-shopcart-by-userId', { params: { id } });
};

export const deleteItemShopCartService = (data) => {
    return axios.delete('/api/delete-item-shopcart', data);
};

// Orders & Payments (Server-Authoritative)
export const createNewOrderService = (data) => {
    return axios.post('/api/create-new-order', data);
};

export const getAllOrder = (data = {}) => {
    return axios.get('/api/get-all-order', {
        params: {
            limit: data.limit ?? '',
            offset: data.offset ?? '',
            statusId: data.statusId ?? '',
        },
    });
};

export const getDetailOrder = (id) => {
    return axios.get('/api/get-detail-order', { params: { id } });
};

export const updateStatusOrderService = (data) => {
    return axios.put('/api/update-status-order', data);
};

export const getAllOrdersByUser = (userId) => {
    return axios.get('/api/get-all-order-by-user', { params: { userId } });
};

export const getAllOrdersByShipper = (data = {}) => {
    return axios.get('/api/get-all-order-by-shipper', {
        params: {
            shipperId: data.shipperId ?? '',
            status: data.status ?? '',
        },
    });
};

export const confirmOrderShipperService = (data) => {
    return axios.put('/api/confirm-order', data);
};

export const updateImageOrderService = (data) => {
    return axios.put('/api/update-image-order', data);
};

export const paymentOrderService = (data) => {
    return axios.post('/api/payment-order', data);
};

export const paymentOrderSuccessService = (data) => {
    return axios.post('/api/payment-order-success', data);
};

export const paymentOrderVnpayService = (data) => {
    return axios.post('/api/payment-order-vnpay', data);
};

export const confirmOrderVnpay = (data) => {
    return axios.post('/api/vnpay_return', data);
};

export const paymentOrderVnpaySuccessService = (data) => {
    return axios.post('/api/payment-order-vnpay-success', data);
};

// Address User
export const createNewAddressUserrService = (data) => {
    return axios.post('/api/create-new-address-user', data);
};

export const deleteAddressUserService = (data) => {
    return axios.delete('/api/delete-address-user', data);
};

export const editAddressUserService = (data) => {
    return axios.put('/api/edit-address-user', data);
};

export const getAllAddressUserByUserIdService = (userId) => {
    return axios.get('/api/get-all-address-user', { params: { userId } });
};

export const getDetailAddressUserByIdService = (id) => {
    return axios.get('/api/get-detail-address-user-by-id', { params: { id } });
};
