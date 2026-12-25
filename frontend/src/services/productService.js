import axios from '../axios';

export const CreateNewProduct = (data) => {
    return axios.post('/api/create-new-product', data);
};

export const getAllProductUser = (data = {}) => {
    return axios.get('/api/get-all-product-user', {
        params: {
            limit: data.limit ?? '',
            offset: data.offset ?? '',
            sortPrice: data.sortPrice ?? '',
            sortName: data.sortName ?? '',
            categoryId: data.categoryId ?? '',
            brandId: data.brandId ?? '',
            keyword: data.keyword ?? '',
        },
    });
};

export const getAllProductAdmin = (data = {}) => {
    return axios.get('/api/get-all-product-admin', {
        params: {
            limit: data.limit ?? '',
            offset: data.offset ?? '',
            sortPrice: data.sortPrice ?? '',
            sortName: data.sortName ?? '',
            categoryId: data.categoryId ?? '',
            brandId: data.brandId ?? '',
            keyword: data.keyword ?? '',
        },
    });
};

export const handleBanProductService = (data) => {
    return axios.post('/api/unactive-product', data);
};

export const handleActiveProductService = (data) => {
    return axios.post('/api/active-product', data);
};

export const getDetailProductByIdService = (id) => {
    return axios.get('/api/get-detail-product-by-id', { params: { id } });
};

export const UpdateProductService = (data) => {
    return axios.put('/api/update-product', data);
};

export const getAllProductDetailByIdService = (data = {}) => {
    return axios.get('/api/get-all-product-detail-by-id', {
        params: {
            id: data.id,
            limit: data.limit ?? '',
            offset: data.offset ?? '',
        },
    });
};

export const getAllProductDetailImageByIdService = (data = {}) => {
    return axios.get('/api/get-all-product-detail-image-by-id', {
        params: {
            id: data.id,
            limit: data.limit ?? '',
            offset: data.offset ?? '',
        },
    });
};

export const getAllProductDetailSizeByIdService = (data = {}) => {
    return axios.get('/api/get-all-product-detail-size-by-id', {
        params: {
            id: data.id,
            limit: data.limit ?? '',
            offset: data.offset ?? '',
        },
    });
};

export const CreateNewProductDetailService = (data) => {
    return axios.post('/api/create-new-product-detail', data);
};

export const getProductDetailByIdService = (id) => {
    return axios.get('/api/get-product-detail-by-id', { params: { id } });
};

export const UpdateProductDetailService = (data) => {
    return axios.put('/api/update-product-detail', data);
};

export const DeleteProductDetailService = (data) => {
    return axios.delete('/api/delete-product-detail', data);
};

export const createNewProductImageService = (data) => {
    return axios.post('/api/create-product-detail-image', data);
};

export const getProductDetailImageByIdService = (id) => {
    return axios.get('/api/get-product-detail-image-by-id', { params: { id } });
};

export const UpdateProductDetailImageService = (data) => {
    return axios.put('/api/update-product-detail-image', data);
};

export const DeleteProductDetailImageService = (data) => {
    return axios.delete('/api/delete-product-detail-image', data);
};

export const createNewProductSizeService = (data) => {
    return axios.post('/api/create-product-detail-size', data);
};

export const getProductDetailSizeByIdService = (id) => {
    return axios.get('/api/get-detail-product-detail-size-by-id', { params: { id } });
};

export const UpdateProductDetailSizeService = (data) => {
    return axios.put('/api/update-product-detail-size', data);
};

export const DeleteProductDetailSizeService = (data) => {
    return axios.delete('/api/delete-product-detail-size', data);
};

export const getProductFeatureService = (limit) => {
    return axios.get('/api/get-product-feature', { params: { limit } });
};

export const getProductNewService = (limit) => {
    return axios.get('/api/get-product-new', { params: { limit } });
};

export const getProductShopcartService = (data = {}) => {
    return axios.get('/api/get-product-shopcart', {
        params: { userId: data.userId, limit: data.limit },
    });
};

export const getProductRecommendService = (data = {}) => {
    return axios.get('/api/get-product-recommend', {
        params: { userId: data.userId, limit: data.limit, productId: data.productId },
    });
};

// Reviews
export const createNewReviewService = (data) => {
    return axios.post('/api/create-new-review', data);
};

export const getAllReviewByProductIdService = (id) => {
    return axios.get('/api/get-all-review-by-productId', { params: { id } });
};

export const ReplyReviewService = (data) => {
    return axios.post('/api/reply-review', data);
};

export const deleteReviewService = (data) => {
    return axios.delete('/api/delete-review', data);
};
