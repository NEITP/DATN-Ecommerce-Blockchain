import { legacy_createStore as createStore, applyMiddleware, compose } from 'redux';
import { thunk } from 'redux-thunk';
import { persistStore } from 'redux-persist';
import rootReducer from '../reducer';

const isDevelopment = Boolean(import.meta.env.DEV);

const middleware = [thunk];

const composeEnhancers =
    isDevelopment && typeof window !== 'undefined' && window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__
        ? window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__
        : compose;

const store = createStore(rootReducer, composeEnhancers(applyMiddleware(...middleware)));

export const dispatch = store.dispatch;
export const persistor = persistStore(store);
export default store;
