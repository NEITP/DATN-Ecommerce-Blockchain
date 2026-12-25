import React, { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import { StorefrontProvider } from './context/StorefrontContext';
import CollectionsPage from './container/Shop/CollectionsPage';
import './css/storefront.scss';
import Header from './container/Header/Header';
import TopMenu from './container/Header/TopMenu';
import Footer from './container/Footer/Footer';
import HomePage from './container/Home/HomePage';
import ShopPage from './container/Shop/ShopPage';
import DetailProductPage from './container/DetailProduct/DetailProductPage';
import ShopCartPage from './container/ShopCart/ShopCartPage';
import BlogPage from './container/Blog/BlogPage';
import DetailBlog from './container/Blog/DetailBlog';
import VerifyEmail from './container/System/Email/VerifyEmail';
import LoginWebPage from './container/Login/LoginWebPage';
import UserHomePage from './container/User/UseHomePage';
import VoucherHomePage from './container/Voucher/VoucherHomePage';
import OrderHomePage from './container/Order/OrderHomePage';
import PaymentSuccess from './container/User/PaymentSuccess';
import VnpayPaymentPage from './container/Order/VnpayPaymentPage';
import VnpayPaymentSuccess from './container/Order/VnpayPaymentSuccess';
import AboutPage from './components/common/AboutPage';
import NotFoundPage from './components/common/NotFoundPage';
import { ProtectedRoute, AdminRoute } from './components/common/RouteGuards';
import { safeParseUser } from './utils/CommonUtils';

const HomePageAdmin = lazy(() => import('./container/System/HomePageAdmin'));

const StorefrontLayout = ({ children }) => (
    <StorefrontProvider>
        <Header />
        {children}
        <Footer />
    </StorefrontProvider>
);

const CheckoutLayout = ({ children }) => {
    const user = safeParseUser();
    return (
        <>
            <TopMenu user={user} />
            {children}
            <Footer />
        </>
    );
};

const AdminLoadingFallback = () => (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="text-center">
            <div className="spinner-border text-success mb-3" role="status">
                <span className="visually-hidden">Đang tải...</span>
            </div>
            <p className="text-muted mb-0">Đang tải trang quản trị...</p>
        </div>
    </div>
);

function App() {
    return (
        <div className="App">
            <Routes>
                <Route
                    path="/"
                    element={
                        <StorefrontLayout>
                            <HomePage />
                        </StorefrontLayout>
                    }
                />
                <Route
                    path="/shop"
                    element={
                        <StorefrontLayout>
                            <ShopPage />
                        </StorefrontLayout>
                    }
                />
                <Route
                    path="/detail-product/:id"
                    element={
                        <StorefrontLayout>
                            <DetailProductPage />
                        </StorefrontLayout>
                    }
                />
                <Route
                    path="/shopcart"
                    element={
                        <StorefrontLayout>
                            <ShopCartPage />
                        </StorefrontLayout>
                    }
                />
                <Route
                    path="/login"
                    element={
                        <StorefrontLayout>
                            <LoginWebPage />
                        </StorefrontLayout>
                    }
                />
                <Route
                    path="/voucher"
                    element={
                        <StorefrontLayout>
                            <VoucherHomePage />
                        </StorefrontLayout>
                    }
                />
                <Route
                    path="/blog"
                    element={
                        <StorefrontLayout>
                            <BlogPage />
                        </StorefrontLayout>
                    }
                />
                <Route
                    path="/blog-detail/:id"
                    element={
                        <StorefrontLayout>
                            <DetailBlog />
                        </StorefrontLayout>
                    }
                />
                <Route
                    path="/about"
                    element={
                        <StorefrontLayout>
                            <AboutPage />
                        </StorefrontLayout>
                    }
                />
                <Route
                    path="/verify-email"
                    element={
                        <StorefrontLayout>
                            <VerifyEmail />
                        </StorefrontLayout>
                    }
                />

                {/* Protected Customer Routes */}
                {['/wishlist', '/recently-viewed'].map(path => (
                    <Route key={path} path={path} element={
                        <ProtectedRoute>
                            <StorefrontLayout><CollectionsPage /></StorefrontLayout>
                        </ProtectedRoute>
                    } />
                ))}
                <Route
                    path="/user/*"
                    element={
                        <ProtectedRoute>
                            <StorefrontLayout>
                                <UserHomePage />
                            </StorefrontLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/order/:userId"
                    element={
                        <ProtectedRoute>
                            <CheckoutLayout>
                                <OrderHomePage />
                            </CheckoutLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/payment/success"
                    element={
                        <ProtectedRoute>
                            <StorefrontLayout>
                                <PaymentSuccess />
                            </StorefrontLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/payment/vnpay"
                    element={
                        <ProtectedRoute>
                            <CheckoutLayout>
                                <VnpayPaymentPage />
                            </CheckoutLayout>
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/payment/vnpay_return"
                    element={
                        <ProtectedRoute>
                            <CheckoutLayout>
                                <VnpayPaymentSuccess />
                            </CheckoutLayout>
                        </ProtectedRoute>
                    }
                />

                {/* Admin Routes (Lazy-loaded + RBAC guarded) */}
                <Route
                    path="/admin/*"
                    element={
                        <AdminRoute>
                            <Suspense fallback={<AdminLoadingFallback />}>
                                <HomePageAdmin />
                            </Suspense>
                        </AdminRoute>
                    }
                />

                {/* 404 Catch-all */}
                <Route
                    path="*"
                    element={
                        <StorefrontLayout>
                            <NotFoundPage />
                        </StorefrontLayout>
                    }
                />
            </Routes>

            <ToastContainer
                position="top-right"
                autoClose={4000}
                hideProgressBar={false}
                newestOnTop={false}
                closeOnClick
                rtl={false}
                pauseOnFocusLoss
                draggable
                pauseOnHover
            />
        </div>
    );
}

export default App;
