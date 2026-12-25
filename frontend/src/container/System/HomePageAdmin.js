import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { SuperAdminRoute } from '../../components/common/RouteGuards';
import Footer from './Footer';
import Header from './Header';
import SideBar from './SideBar';
import Home from './Home';
import ManageUser from './User/ManageUser';
import Adduser from './User/Adduser';
import ManageCategory from './Category/ManageCategory';
import AddCategory from './Category/AddCategory';
import ManageBrand from './Brand/ManageBrand';
import AddBrand from './Brand/AddBrand';
import Information from './User/Information';
import ChangePassword from './User/ChangePassword';
import AddProduct from './Product/AddProduct';
import ManageProduct from './Product/ManageProduct';
import EditProduct from './Product/EditProduct';
import ManageProductDetail from './Product/ProductDetail/ManageProductDetail';
import ManageProductImage from './Product/ProductImage/ManageProductImage';
import AddProductDetail from './Product/ProductDetail/AddProductDetail';
import EditProductDetail from './Product/ProductDetail/EditProductDetail';
import AddBanner from './Banner/AddBanner';
import ManageBanner from './Banner/ManageBanner';
import AddBlog from './Blog/AddBlog';
import ManageBlog from './Blog/ManageBlog';
import ManageSubject from './Subject/ManageSubject';
import AddSubject from './Subject/AddSubject';
import ManageTypeShip from './TypeShip/ManageTypeShip';
import AddTypeShip from './TypeShip/AddTypeShip';
import AddTypeVoucher from './Voucher/AddTypeVoucher';
import ManageTypeVoucher from './Voucher/ManageTypeVoucher';
import AddVoucher from './Voucher/AddVoucher';
import ManageVoucher from './Voucher/ManageVoucher';
import ManageOrder from './Order/ManageOrder';
import DetailOrder from './Order/DetailOrder';
import Message from './Message/Message';
import AddSupplier from './Supplier/AddSupplier';
import ManageSupplier from './Supplier/ManageSupplier';
import AddReceipt from './Receipt/AddReceipt';
import ManageReceipt from './Receipt/ManageReceipt';
import DetailReceipt from './Receipt/DetailReceipt';
import Turnover from './Statistic/Turnover';
import Profit from './Statistic/Profit';
import StockProduct from './Statistic/StockProduct';
import ManageBlockchainLog from './BlockchainLog/BlockchainLog';
import ManageBlockchainLogLC from './BlockchainLog/BlockchainLogLC';

import './admin.scss';

function HomePageAdmin() {
    const { pathname } = useLocation();
    const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 991px)').matches);
    const [toggled, setToggled] = useState(false);
    const open = mobile ? toggled : !toggled;

    useEffect(() => {
        const match = window.matchMedia('(max-width: 991px)');
        const resize = () => { setMobile(match.matches); setToggled(false); };
        match.addEventListener('change', resize);
        return () => match.removeEventListener('change', resize);
    }, []);
    useEffect(() => {
        if (mobile) setToggled(false);
        window.scrollTo(0, 0);
    }, [mobile, pathname]);

    return (
        <div className={'ea-admin' + (open ? ' ea-open' : '')}
            onKeyDown={e => { if (mobile && e.key === 'Escape') setToggled(false); }}>
            <Header key={pathname} open={open} onToggleSidebar={() => setToggled(!toggled)} />
            <div>
                {open && <SideBar key={pathname} />}
                {mobile && open && <button type="button" className="ea-overlay" aria-label="Đóng menu quản trị" onClick={() => setToggled(false)} />}
                <div className="ea-content">
                    <main>
                        <Routes>
                            <Route index element={<Home />} />

                            {/* SuperAdmin (R1) only: User management, Analytics, Blockchain */}
                            <Route path="list-user" element={<SuperAdminRoute><ManageUser /></SuperAdminRoute>} />
                            <Route path="add-user" element={<SuperAdminRoute><Adduser /></SuperAdminRoute>} />
                            <Route path="edit-user/:id" element={<SuperAdminRoute><Adduser /></SuperAdminRoute>} />
                            <Route path="turnover" element={<SuperAdminRoute><Turnover /></SuperAdminRoute>} />
                            <Route path="profit" element={<SuperAdminRoute><Profit /></SuperAdminRoute>} />
                            <Route path="stock-product" element={<SuperAdminRoute><StockProduct /></SuperAdminRoute>} />
                            <Route path="BlockchainLogDB" element={<SuperAdminRoute><ManageBlockchainLog /></SuperAdminRoute>} />
                            <Route path="BlockchainLogLC" element={<SuperAdminRoute><ManageBlockchainLogLC /></SuperAdminRoute>} />

                            {/* Operational Admin & Staff (R1 & R4) */}
                            <Route path="list-category" element={<ManageCategory />} />
                            <Route path="add-category" element={<AddCategory />} />
                            <Route path="edit-category/:id" element={<AddCategory />} />
                            <Route path="list-brand" element={<ManageBrand />} />
                            <Route path="add-brand" element={<AddBrand />} />
                            <Route path="edit-brand/:id" element={<AddBrand />} />
                            <Route path="infor/:id" element={<Information />} />
                            <Route path="change-password/:id" element={<ChangePassword />} />
                            <Route path="add-product" element={<AddProduct />} />
                            <Route path="edit-product/:id" element={<EditProduct />} />
                            <Route path="list-product" element={<ManageProduct />} />
                            <Route path="add-supplier" element={<AddSupplier />} />
                            <Route path="edit-supplier/:id" element={<AddSupplier />} />
                            <Route path="list-supplier" element={<ManageSupplier />} />
                            <Route path="add-receipt" element={<AddReceipt />} />
                            <Route path="list-receipt" element={<ManageReceipt />} />
                            <Route path="detail-receipt/:id" element={<DetailReceipt />} />
                            <Route path="list-product-detail/:id" element={<ManageProductDetail />} />
                            <Route path="list-product-detail-image/:id" element={<ManageProductImage />} />
                            <Route path="add-product-detail/:id" element={<AddProductDetail />} />
                            <Route path="update-product-detail/:id" element={<EditProductDetail />} />
                            <Route path="add-banner" element={<AddBanner />} />
                            <Route path="edit-banner/:id" element={<AddBanner />} />
                            <Route path="list-banner" element={<ManageBanner />} />
                            <Route path="add-blog" element={<AddBlog />} />
                            <Route path="list-blog" element={<ManageBlog />} />
                            <Route path="edit-blog/:id" element={<AddBlog />} />
                            <Route path="list-subject" element={<ManageSubject />} />
                            <Route path="add-subject" element={<AddSubject />} />
                            <Route path="edit-subject/:id" element={<AddSubject />} />
                            <Route path="list-typeship" element={<ManageTypeShip />} />
                            <Route path="add-typeship" element={<AddTypeShip />} />
                            <Route path="edit-typeship/:id" element={<AddTypeShip />} />
                            <Route path="add-typevoucher" element={<AddTypeVoucher />} />
                            <Route path="list-typevoucher" element={<ManageTypeVoucher />} />
                            <Route path="edit-typevoucher/:id" element={<AddTypeVoucher />} />
                            <Route path="add-voucher" element={<AddVoucher />} />
                            <Route path="edit-voucher/:id" element={<AddVoucher />} />
                            <Route path="list-voucher" element={<ManageVoucher />} />
                            <Route path="list-order" element={<ManageOrder />} />
                            <Route path="order-detail/:id" element={<DetailOrder />} />
                            <Route path="chat" element={<Message />} />

                            <Route path="*" element={<Navigate to="/admin" replace />} />
                        </Routes>
                    </main>
                    <Footer />
                </div>
            </div>
        </div>
    );
}

export default HomePageAdmin;
