import axios from '../axios';

// User Management endpoints
export const getAllUsers = (data = {}) => {
    return axios.get('/api/get-all-user', {
        params: {
            limit: data.limit ?? '',
            offset: data.offset ?? '',
            keyword: data.keyword ?? '',
        },
    });
};

export const createNewUser = (data) => {
    return axios.post('/api/create-new-user', data);
};

export const UpdateUserService = (data) => {
    return axios.put('/api/update-user', data);
};

export const DeleteUserService = (userId) => {
    return axios.delete('/api/delete-user', {
        data: { id: userId },
    });
};

export const getDetailUserById = (id) => {
    return axios.get('/api/get-detail-user-by-id', { params: { id } });
};

// Re-export modular domain services for backward compatibility across components
export * from './authService';
export * from './uploadService';
export * from './productService';
export * from './orderService';
export * from './voucherService';
export * from './blogService';
export * from './adminService';
export * from './blockchainService';
export * from './messageService';
