import axios from '../axios';

export const createNewBlogrService = (data) => {
    return axios.post('/api/create-new-blog', data);
};

export const updateBlogService = (data) => {
    return axios.put('/api/update-blog', data);
};

export const deleteBlogService = (data) => {
    return axios.delete('/api/delete-blog', data);
};

export const getDetailBlogByIdService = (id) => {
    return axios.get('/api/get-detail-blog', { params: { id } });
};

export const getAllBlog = (data = {}) => {
    return axios.get('/api/get-all-blog', {
        params: {
            limit: data.limit ?? '',
            offset: data.offset ?? '',
            subjectId: data.subjectId ?? '',
            keyword: data.keyword ?? '',
        },
    });
};

export const getFeatureBlog = (limit) => {
    return axios.get('/api/get-feature-blog', { params: { limit } });
};

export const getNewBlog = (limit) => {
    return axios.get('/api/get-new-blog', { params: { limit } });
};

export const getAllCategoryBlogService = (type) => {
    return axios.get('/api/get-all-category-blog', { params: { type } });
};

export const createNewcommentService = (data) => {
    return axios.post('/api/create-new-comment', data);
};

export const getAllcommentByBlogIdService = (id) => {
    return axios.get('/api/get-all-comment-by-blogId', { params: { id } });
};

export const ReplycommentService = (data) => {
    return axios.post('/api/reply-comment', data);
};

export const deletecommentService = (data) => {
    return axios.delete('/api/delete-comment', data);
};
