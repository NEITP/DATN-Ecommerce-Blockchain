import axios from 'axios';
import { clearAuthStorage, getAuthToken } from './utils/CommonUtils';

const baseURL = (import.meta.env.VITE_BACKEND_URL || '').replace(/\/+$/, '');

const instance = axios.create({
    baseURL,
    timeout: 30000,
});

// Always register request interceptor unconditionally so login/logout work without page reload
instance.interceptors.request.use(
    (config) => {
        const token = getAuthToken();
        if (token) {
            config.headers = config.headers || {};
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Unwrap response.data on success; normalize error payloads safely without unhandled rejections
instance.interceptors.response.use(
    (response) => response.data,
    (error) => {
        const status = error?.response?.status;
        const data = error?.response?.data;

        if (status === 401) {
            const reqUrl = error?.config?.url || '';
            const isAuthAttempt =
                reqUrl.includes('/api/login') ||
                reqUrl.includes('/api/auth/') ||
                reqUrl.includes('/api/changepassword');

            if (!isAuthAttempt && getAuthToken()) {
                clearAuthStorage();
                if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
                    window.location.href = '/login';
                }
            }
        }

        if (data && typeof data === 'object') {
            return Promise.resolve({
                errCode: data.errCode !== undefined ? data.errCode : status || -1,
                errMessage: data.errMessage || data.message || error.message || 'Đã xảy ra lỗi',
                ...data,
            });
        }

        return Promise.resolve({
            errCode: status || -1,
            errMessage: error?.message || 'Không thể kết nối đến máy chủ',
        });
    }
);

export default instance;
