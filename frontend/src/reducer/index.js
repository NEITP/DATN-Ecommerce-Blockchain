import { combineReducers } from 'redux';
import { persistReducer } from 'redux-persist';
import storage from 'redux-persist/lib/storage';
import autoMergeLevel2 from 'redux-persist/lib/stateReconciler/autoMergeLevel2';
import shopCartReducer from './shopCartReducer';

const shopcartPersistConfig = {
    key: 'shopcart',
    storage,
    stateReconciler: autoMergeLevel2,
    whitelist: ['listCartItem'],
};

const rootReducer = combineReducers({
    shopcart: persistReducer(shopcartPersistConfig, shopCartReducer),
});

export default rootReducer;
