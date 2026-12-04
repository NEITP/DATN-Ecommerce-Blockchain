import { SHOP_CART } from '../utils/constant';

const initState = {
    listCartItem: [],
    dataVoucher: {},
    dataTypeShip: {},
};

const shopCartReducer = (state = initState, action) => {
    switch (action.type) {
        case SHOP_CART.ADD_ITEM_CART_SUCCESS:
        case SHOP_CART.ADD_ITEM_CART_FAILD:
            return { ...state };
        case SHOP_CART.GET_ITEM_CART_SUCCESS:
            return {
                ...state,
                listCartItem: Array.isArray(action.data) ? action.data : [],
            };
        case SHOP_CART.GET_ITEM_CART_FAILD:
            return {
                ...state,
                listCartItem: [],
            };
        case SHOP_CART.CHOOSE_VOUCHER_START:
            return {
                ...state,
                dataVoucher: action.data || {},
            };
        case SHOP_CART.CHOOSE_TYPESHIP_START:
            return {
                ...state,
                dataTypeShip: action.data || {},
            };
        case SHOP_CART.CLEAR_CART_STATE:
            return { ...initState };
        default:
            return state;
    }
};

export default shopCartReducer;
