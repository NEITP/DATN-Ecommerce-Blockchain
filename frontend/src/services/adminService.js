import axios from '../axios';

// Allcode
export const getAllCodeService = (type) => {
    return axios.get('/api/get-all-code', { params: { type } });
};

export const getListAllCodeService = (data = {}) => {
    return axios.get('/api/get-list-allcode', {
        params: {
            type: data.type ?? '',
            limit: data.limit ?? '',
            offset: data.offset ?? '',
            keyword: data.keyword ?? '',
        },
    });
};

export const createAllCodeService = (data) => {
    return axios.post('/api/create-new-all-code', data);
};

export const getDetailAllcodeById = (id) => {
    return axios.get('/api/get-detail-all-code-by-id', { params: { id } });
};

export const UpdateAllcodeService = (data) => {
    return axios.put('/api/update-all-code', data);
};

export const DeleteAllcodeService = (allcodeId) => {
    return axios.delete('/api/delete-all-code', {
        data: { id: allcodeId },
    });
};

// Banner
export const createNewBannerService = (data) => {
    return axios.post('/api/create-new-banner', data);
};

export const updateBannerService = (data) => {
    return axios.put('/api/update-banner', data);
};

export const deleteBannerService = (data) => {
    return axios.delete('/api/delete-banner', data);
};

export const getDetailBannerByIdService = (id) => {
    return axios.get('/api/get-detail-banner', { params: { id } });
};

export const getAllBanner = (data = {}) => {
    return axios.get('/api/get-all-banner', {
        params: {
            limit: data.limit ?? '',
            offset: data.offset ?? '',
            keyword: data.keyword ?? '',
        },
    });
};

// TypeShip
export const createNewTypeShipService = (data) => {
    return axios.post('/api/create-new-typeship', data);
};

export const updateTypeShipService = (data) => {
    return axios.put('/api/update-typeship', data);
};

export const deleteTypeShipService = (data) => {
    return axios.delete('/api/delete-typeship', data);
};

export const getDetailTypeShipByIdService = (id) => {
    return axios.get('/api/get-detail-typeship', { params: { id } });
};

export const getAllTypeShip = (data = {}) => {
    return axios.get('/api/get-all-typeship', {
        params: {
            limit: data.limit ?? '',
            offset: data.offset ?? '',
            keyword: data.keyword ?? '',
        },
    });
};

// Supplier
export const createNewSupplierService = (data) => {
    return axios.post('/api/create-new-supplier', data);
};

export const updateSupplierService = (data) => {
    return axios.put('/api/update-supplier', data);
};

export const deleteSupplierService = (data) => {
    return axios.delete('/api/delete-supplier', data);
};

export const getDetailSupplierByIdService = (id) => {
    return axios.get('/api/get-detail-supplier', { params: { id } });
};

export const getAllSupplier = (data = {}) => {
    return axios.get('/api/get-all-supplier', {
        params: {
            limit: data.limit ?? '',
            offset: data.offset ?? '',
            keyword: data.keyword ?? '',
        },
    });
};

// Receipt
export const createNewReceiptService = (data) => {
    return axios.post('/api/create-new-receipt', data);
};

export const updateReceiptService = (data) => {
    return axios.put('/api/update-receipt', data);
};

export const deleteReceiptService = (data) => {
    return axios.delete('/api/delete-receipt', data);
};

export const getDetailReceiptByIdService = (id) => {
    return axios.get('/api/get-detail-receipt', { params: { id } });
};

export const getAllReceipt = (data = {}) => {
    return axios.get('/api/get-all-receipt', {
        params: {
            limit: data.limit ?? '',
            offset: data.offset ?? '',
        },
    });
};

export const createNewReceiptDetailService = (data) => {
    return axios.post('/api/create-new-detail-receipt', data);
};

// Statistics
export const getCountCardStatistic = () => {
    return axios.get('/api/get-count-card-statistic');
};

export const getCountStatusOrder = (data = {}) => {
    return axios.get('/api/get-count-status-order', {
        params: {
            oneDate: data.oneDate ?? '',
            twoDate: data.twoDate ?? '',
            type: data.type ?? '',
        },
    });
};

export const getStatisticByMonth = (year) => {
    return axios.get('/api/get-statistic-by-month', { params: { year } });
};

export const getStatisticByDay = (data = {}) => {
    return axios.get('/api/get-statistic-by-day', {
        params: { year: data.year, month: data.month },
    });
};

export const getStatisticOverturn = (data = {}) => {
    return axios.get('/api/get-statistic-overturn', {
        params: {
            oneDate: data.oneDate ?? '',
            twoDate: data.twoDate ?? '',
            type: data.type ?? '',
        },
    });
};

export const getStatisticProfit = (data = {}) => {
    return axios.get('/api/get-statistic-profit', {
        params: {
            oneDate: data.oneDate ?? '',
            twoDate: data.twoDate ?? '',
            type: data.type ?? '',
        },
    });
};

export const getStatisticStockProduct = (data = {}) => {
    return axios.get('/api/get-statistic-stock-product', {
        params: {
            limit: data.limit ?? '',
            offset: data.offset ?? '',
        },
    });
};
