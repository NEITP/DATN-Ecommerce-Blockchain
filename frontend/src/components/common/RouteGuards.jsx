import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getAuthToken, safeParseUser } from '../../utils/CommonUtils';
import { USER_ROLE } from '../../utils/constant';

export const ProtectedRoute = ({ children }) => {
    const location = useLocation();
    const token = getAuthToken();
    const user = safeParseUser();

    if (!token || !user) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    return children;
};

export const AdminRoute = ({ children }) => {
    const location = useLocation();
    const token = getAuthToken();
    const user = safeParseUser();

    if (!token || !user) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    if (user.roleId !== USER_ROLE.ADMIN && user.roleId !== USER_ROLE.STAFF) {
        return <Navigate to="/" replace />;
    }

    return children;
};

export const SuperAdminRoute = ({ children }) => {
    const location = useLocation();
    const token = getAuthToken();
    const user = safeParseUser();

    if (!token || !user) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    if (user.roleId !== USER_ROLE.ADMIN) {
        return <Navigate to="/admin" replace />;
    }

    return children;
};

export const ShipperRoute = ({ children }) => {
    const location = useLocation();
    const token = getAuthToken();
    const user = safeParseUser();

    if (!token || !user) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    const allowed = [USER_ROLE.ADMIN, USER_ROLE.STAFF, USER_ROLE.SHIPPER];
    if (!allowed.includes(user.roleId)) {
        return <Navigate to="/" replace />;
    }

    return children;
};
