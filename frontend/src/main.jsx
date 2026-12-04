import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { BrowserRouter } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import 'react-toastify/dist/ReactToastify.css';
import './index.css';
import './css/App.css';
import store, { persistor } from './store/store';
import ErrorBoundary from './components/common/ErrorBoundary';
import { SocketProvider } from './context/SocketContext';
import App from './App';

const rootEl = document.getElementById('root');
createRoot(rootEl).render(
    <React.StrictMode>
        <Provider store={store}>
            <PersistGate loading={null} persistor={persistor}>
                <BrowserRouter>
                    <ErrorBoundary>
                        <SocketProvider>
                            <App />
                        </SocketProvider>
                    </ErrorBoundary>
                </BrowserRouter>
            </PersistGate>
        </Provider>
    </React.StrictMode>
);
