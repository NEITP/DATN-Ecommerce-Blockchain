import { SHOP_CART } from '../utils/constant';
import { addShopCartService, getAllShopCartByUserIdService } from '../services/orderService';
import { toast } from 'react-toastify';

export const addItemCartStart = (data) => {
    return async (dispatch) => {
        try {
            const res = await addShopCartService(data);
            if (res && res.errCode === 0) {
                dispatch(getItemCartStart(data.userId));
                dispatch(addItemCartSuccess());
                toast.success('Đã thêm sản phẩm vào giỏ hàng');
            } else {
                dispatch(addItemCartFaild());
                toast.error(res?.errMessage || 'Không thể thêm vào giỏ hàng');
            }
        } catch (error) {
            dispatch(addItemCartFaild());
            toast.error('Lỗi kết nối khi thêm vào giỏ hàng');
        }
    };
};

export const addItemCartSuccess = () => ({
    type: SHOP_CART.ADD_ITEM_CART_SUCCESS,
});

export const addItemCartFaild = () => ({
    type: SHOP_CART.ADD_ITEM_CART_FAILD,
});

export const getItemCartStart = (id) => {
    return async (dispatch) => {
        if (!id) {
            dispatch(getItemCartFaild());
            return;
        }
        try {
            const res = await getAllShopCartByUserIdService(id);
            if (res && res.errCode === 0) {
                dispatch(getItemCartSuccess(res.data || []));
            } else {
                dispatch(getItemCartFaild());
            }
        } catch {
            dispatch(getItemCartFaild());
        }
    };
};

export const getItemCartSuccess = (data) => ({
    type: SHOP_CART.GET_ITEM_CART_SUCCESS,
    data,
});

export const getItemCartFaild = () => ({
    type: SHOP_CART.GET_ITEM_CART_FAILD,
});

export const ChooseVoucherStart = (data) => ({
    type: SHOP_CART.CHOOSE_VOUCHER_START,
    data,
});

export const ChooseTypeShipStart = (data) => ({
    type: SHOP_CART.CHOOSE_TYPESHIP_START,
    data,
});

export const clearCartState = () => ({
    type: SHOP_CART.CLEAR_CART_STATE,
});
