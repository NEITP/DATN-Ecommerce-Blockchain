export const path = {
    HOME: '/',
    HOMEPAGE: '/home',
};

export const SHOP_CART = {
    ADD_ITEM_CART_START: 'ADD_ITEM_CART_START',
    ADD_ITEM_CART_SUCCESS: 'ADD_ITEM_CART_SUCCESS',
    ADD_ITEM_CART_FAILD: 'ADD_ITEM_CART_FAILD',

    GET_ITEM_CART_START: 'GET_ITEM_CART_START',
    GET_ITEM_CART_SUCCESS: 'GET_ITEM_CART_SUCCESS',
    GET_ITEM_CART_FAILD: 'GET_ITEM_CART_FAILD',

    CHOOSE_VOUCHER_START: 'CHOOSE_VOUCHER_START',
    CHOOSE_TYPESHIP_START: 'CHOOSE_TYPESHIP_START',
    CLEAR_CART_STATE: 'CLEAR_CART_STATE',
};

export const CRUD_ACTIONS = {
    CREATE: 'CREATE',
    UPDATE: 'UPDATE',
};

export const manageActions = {
    ADD: 'ADD',
    EDIT: 'EDIT',
    DELETE: 'DELETE',
};

export const dateFormat = {
    SEND_TO_SERVER: 'DD/MM/YYYY',
};

export const YesNoObj = {
    YES: 'Y',
    NO: 'N',
};

export const USER_ROLE = {
    ADMIN: 'R1',
    USER: 'R2',
    SHIPPER: 'R3',
    STAFF: 'R4',
};

export const PAGINATION = {
    pagerow: 15,
};

export const PAGINATION2 = {
    pagerow: 15,
};

export const PREFIX_CURRENCY = {
    minimumFractionDigits: 0,
};

export const EXCHANGE_RATES = {
    USD: 24300,
};

export const DEFAULT_AVATAR =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#e9ecef"/><circle cx="60" cy="44" r="22" fill="#adb5bd"/><path d="M22 108c0-21 17-36 38-36s38 15 38 36" fill="#adb5bd"/></svg>'
    );
