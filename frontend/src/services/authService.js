import axios from '../axios';

export const handleLoginService = (data) => {
    return axios.post('/api/login', data);
};

export const socialLoginService = (data) => {
    return axios.post('/api/auth/social-login', data);
};

export const registerPhoneService = (data) => {
    return axios.post('/api/auth/register-phone', data);
};

export const handleSendVerifyEmail = (data) => {
    return axios.post('/api/send-verify-email', data);
};

export const handleVerifyEmail = (data) => {
    return axios.post('/api/verify-email', data);
};

export const handleChangePassword = (data) => {
    return axios.post('/api/changepassword', data);
};

export const sendForgotPasswordEmail = (data) => {
    return axios.post('/api/send-forgotpassword-email', data);
};

export const resetForgotPassword = (data) => {
    return axios.post('/api/forgotpassword-email', data);
};

export const checkPhonenumberEmail = (data = {}) => {
    return axios.get('/api/check-phonenumber-email', {
        params: {
            phonenumber: data.phonenumber || '',
            email: data.email || '',
        },
    });
};
