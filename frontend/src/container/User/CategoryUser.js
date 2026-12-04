import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getDetailUserById } from '../../services/userService';
import { resolveAvatarUrl } from '../../utils/CommonUtils';

const orderLogo = '/resources/img/orderLogo.png';
const storeVoucherLogo = '/resources/img/storeVoucher.png';

function CategoryUser({ id }) {
    const [user, setUser] = useState(null);

    useEffect(() => {
        if (!id) return undefined;
        let isMounted = true;
        const fetchUser = async () => {
            const res = await getDetailUserById(id);
            if (isMounted && res && res.errCode === 0) {
                setUser(res.data);
            }
        };
        fetchUser();
        return () => {
            isMounted = false;
        };
    }, [id]);

    return (
        <div className="col-md-3 border-left p-3">
            <div className="d-flex align-items-center gap-2 mb-4 pb-3 border-bottom">
                <img
                    src={resolveAvatarUrl(user?.image)}
                    alt="Avatar"
                    className="rounded-circle"
                    width={48}
                    height={48}
                    style={{ objectFit: 'cover' }}
                />
                <div>
                    <div className="fw-bold">
                        {user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Tài khoản'}
                    </div>
                    <Link to={`/user/detail/${id || ''}`} className="small text-muted">
                        <i className="fas fa-pen me-1" />
                        Sửa hồ sơ
                    </Link>
                </div>
            </div>

            <ul className="list-unstyled d-flex flex-column gap-3">
                <li>
                    <Link to={`/user/detail/${id || ''}`} className="text-dark d-flex align-items-center gap-2">
                        <i className="far fa-user text-primary" style={{ width: '20px' }} />
                        <span>Thông tin tài khoản</span>
                    </Link>
                </li>
                <li>
                    <Link to={`/user/address/${id || ''}`} className="text-dark d-flex align-items-center gap-2">
                        <i className="fas fa-map-marker-alt text-danger" style={{ width: '20px' }} />
                        <span>Địa chỉ nhận hàng</span>
                    </Link>
                </li>
                <li>
                    <Link to={`/user/changepassword/${id || ''}`} className="text-dark d-flex align-items-center gap-2">
                        <i className="fas fa-key text-warning" style={{ width: '20px' }} />
                        <span>Đổi mật khẩu</span>
                    </Link>
                </li>
                <li>
                    <Link to={`/user/order/${id || ''}`} className="text-dark d-flex align-items-center gap-2">
                        <img src={orderLogo} alt="Đơn mua" width={20} height={20} />
                        <span>Đơn mua</span>
                    </Link>
                </li>
                <li>
                    <Link to={`/user/store-voucher/${id || ''}`} className="text-dark d-flex align-items-center gap-2">
                        <img src={storeVoucherLogo} alt="Kho Voucher" width={20} height={20} />
                        <span>Kho voucher</span>
                    </Link>
                </li>
                <li>
                    <Link to="/user/messenger" className="text-dark d-flex align-items-center gap-2">
                        <i className="fab fa-facebook-messenger text-info" style={{ width: '20px' }} />
                        <span>Tin nhắn hỗ trợ</span>
                    </Link>
                </li>
            </ul>
        </div>
    );
}

export default CategoryUser;
