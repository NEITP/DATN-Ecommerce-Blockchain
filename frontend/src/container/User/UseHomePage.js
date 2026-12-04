import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { safeParseUser } from '../../utils/CommonUtils';
import DetailUserPage from './DetailUserPage';
import CategoryUser from './CategoryUser';
import StoreVoucher from './StoreVoucher';
import AddressUser from './AddressUser';
import ChangePassword from '../System/User/ChangePassword';
import OrderUser from './OrderUser';
import MessagePage from '../Message/MessagePage';

function UserHomePage() {
    const [user, setUser] = useState(null);

    useEffect(() => {
        setUser(safeParseUser());
    }, []);

    return (
        <Routes>
            <Route path="messenger" element={<MessagePage />} />
            <Route
                path="*"
                element={
                    <div
                        style={{ display: 'flex', flexWrap: 'wrap' }}
                        className="container rounded bg-white mt-5 mb-5"
                    >
                        <div className="flex-grow-1" style={{ minWidth: '280px' }}>
                            <Routes>
                                <Route path="detail/:id" element={<DetailUserPage />} />
                                <Route path="store-voucher/:id" element={<StoreVoucher id={user?.id} />} />
                                <Route path="address/:id" element={<AddressUser id={user?.id} />} />
                                <Route path="order/:id" element={<OrderUser id={user?.id} />} />
                                <Route path="changepassword/:id" element={<ChangePassword id={user?.id} />} />
                                <Route
                                    path="*"
                                    element={
                                        user?.id ? (
                                            <Navigate to={`/user/detail/${user.id}`} replace />
                                        ) : (
                                            <Navigate to="/login" replace />
                                        )
                                    }
                                />
                            </Routes>
                        </div>
                        <CategoryUser id={user?.id} />
                    </div>
                }
            />
        </Routes>
    );
}

export default UserHomePage;
