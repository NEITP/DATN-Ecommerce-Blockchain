import axios from '../axios';

export const getAuditOverview = () => axios.get('/api/blockchain/overview');
export const getOrderTimeline = id => axios.get('/api/blockchain/orders/' + encodeURIComponent(id) + '/timeline');

export const getAllBlockchainLog = (data = {}) => {
    return axios.get('/api/get-all-blockchainlog', {
        params: {
            limit: data.limit ?? '',
            offset: data.offset ?? '',
            keyword: data.keyword ?? '',
        },
    });
};

export const getAllBlockchainLogLC = (data = {}) => {
    return axios.get('/api/get-all-blockchainlogLC', {
        params: {
            limit: data.limit ?? '',
            offset: data.offset ?? '',
            keyword: data.keyword ?? '',
        },
    });
};

export const syncBlockchainLogsService = () => {
    return axios.post('/api/blockchain/sync');
};

export const verifyBlockchainLogService = (id) => {
    return axios.get(`/api/blockchain/verify/${encodeURIComponent(id)}`);
};
