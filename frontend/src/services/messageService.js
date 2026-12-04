import axios from '../axios';

export const createNewRoom = (data) => {
    return axios.post('/api/create-new-room', data);
};

export const sendMessage = (data) => {
    return axios.post('/api/sendMessage', data);
};

export const loadMessage = (roomId, userId) => {
    return axios.get('/api/loadMessage', {
        params: { roomId, userId },
    });
};

export const listRoomOfUser = (userId) => {
    return axios.get('/api/listRoomOfUser', {
        params: { userId },
    });
};

export const listRoomOfAdmin = () => {
    return axios.get('/api/listRoomOfAdmin');
};
