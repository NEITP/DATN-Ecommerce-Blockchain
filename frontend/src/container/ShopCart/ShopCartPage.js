import React, { useEffect, useState } from 'react';
import ShopCartItem from '../../component/ShopCart/ShopCartItem';
import { useSelector, useDispatch } from 'react-redux';
import { ChooseTypeShipStart, getItemCartStart } from '../../action/ShopCartAction';
import {
    getAllTypeShip,
    getAllAddressUserByUserIdService,
    createNewAddressUserrService,
} from '../../services/userService';
import './ShopCartPage.scss';
import VoucherModal from './VoucherModal';
import { useNavigate } from 'react-router-dom';
import AddressUsersModal from './AdressUserModal';
import { toast } from 'react-toastify';
import CommonUtils, { calculateDiscountedPrice, safeParseUser } from '../../utils/CommonUtils';

const storeVoucherLogo = '/resources/img/storeVoucher.png';

function ShopCartPage() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [isOpenModal, setIsOpenModal] = useState(false);
    const [isOpenModalAddressUser, setIsOpenModalAddressUser] = useState(false);
    const [user, setUser] = useState(null);
    const [typeShip, setTypeShip] = useState([]);
    const dataTypeShip = useSelector((state) => state.shopcart.dataTypeShip || {});
    const dataCart = useSelector((state) => state.shopcart.listCartItem || []);
    const dataVoucher = useSelector((state) => state.shopcart.dataVoucher || {});
    const [priceShip, setPriceShip] = useState(0);

    useEffect(() => {
        const userData = safeParseUser();
        setUser(userData);
        if (userData?.id) {
            dispatch(getItemCartStart(userData.id));
        } else {
            toast.error('Hãy đăng nhập để mua hàng');
            return;
        }

        const fetchTypeShip = async () => {
            const res = await getAllTypeShip({ limit: '', offset: '', keyword: '' });
            if (res && res.errCode === 0 && Array.isArray(res.data)) {
                setTypeShip(res.data);
            }
        };
        fetchTypeShip();

        if (dataTypeShip && dataTypeShip.price) {
            setPriceShip(Number(dataTypeShip.price) || 0);
        }
    }, [dispatch]);

    const subtotal = dataCart.reduce((sum, item) => {
        const unitPrice = Number(item?.productDetail?.discountPrice) || 0;
        const qty = Number(item?.quantity) || 0;
        return sum + unitPrice * qty;
    }, 0);

    const discountedSubtotal =
        dataVoucher && dataVoucher.voucherData
            ? calculateDiscountedPrice(subtotal, dataVoucher)
            : subtotal;
    const totalPayment = Math.max(0, discountedSubtotal + (Number(priceShip) || 0));

    const handleOpenAddressUserModal = async () => {
        if (user && user.id) {
            if (dataCart.length === 0) {
                toast.warning('Giỏ hàng của bạn đang trống');
                return;
            }
            const res = await getAllAddressUserByUserIdService(user.id);
            if (res && res.errCode === 0 && Array.isArray(res.data) && res.data.length > 0) {
                navigate(`/order/${user.id}`);
            } else {
                setIsOpenModalAddressUser(true);
            }
        } else {
            toast.error('Hãy đăng nhập để mua hàng');
            navigate('/login');
        }
    };

    const sendDataFromModalAddress = async (data) => {
        setIsOpenModalAddressUser(false);
        const res = await createNewAddressUserrService({
            shipName: data.shipName,
            shipAdress: data.shipAdress,
            shipEmail: data.shipEmail,
            shipPhonenumber: data.shipPhonenumber,
            userId: user.id,
        });
        if (res && res.errCode === 0) {
            toast.success('Thêm địa chỉ thành công!');
            navigate(`/order/${user.id}`);
        } else {
            toast.error(res?.errMessage || 'Thêm địa chỉ thất bại');
        }
    };

    const handleOnChangeTypeShip = (item) => {
        setPriceShip(Number(item.price) || 0);
        dispatch(ChooseTypeShipStart(item));
    };

    return (
        <section className="cart_area">
            <div className="container">
                <div className="cart_inner">
                    <div className="table-responsive">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th scope="col">Sản phẩm</th>
                                    <th scope="col">Giá</th>
                                    <th style={{ textAlign: 'center' }} scope="col">
                                        Số lượng
                                    </th>
                                    <th style={{ textAlign: 'center' }} scope="col">
                                        Tổng tiền
                                    </th>
                                    <th scope="col">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dataCart.length > 0 ? (
                                    dataCart.map((item, index) => {
                                        const name = `${item.productData?.name || ''} - ${item.productDetail?.nameDetail || ''} - ${item.productdetailsizeData?.sizeData?.value || ''}`;
                                        return (
                                            <ShopCartItem
                                                key={item.id || index}
                                                isOrder={false}
                                                id={item.id}
                                                userId={user?.id}
                                                productdetailsizeId={item.productdetailsizeData?.id}
                                                name={name}
                                                price={item.productDetail?.discountPrice || 0}
                                                quantity={item.quantity}
                                                image={item.productDetailImage?.[0]?.image}
                                            />
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={5} className="text-center py-4 text-muted">
                                            Giỏ hàng chưa có sản phẩm nào.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="box-shipping">
                    <h6>Chọn đơn vị vận chuyển</h6>
                    <div>
                        {typeShip.map((item, index) => (
                            <div key={item.id || index} className="form-check">
                                <input
                                    className="form-check-input"
                                    checked={item.id === dataTypeShip?.id}
                                    type="radio"
                                    name="shopcartTypeShip"
                                    id={`shopcartTypeShip${index}`}
                                    onChange={() => handleOnChangeTypeShip(item)}
                                />
                                <label className="form-check-label" htmlFor={`shopcartTypeShip${index}`}>
                                    {item.type} - {CommonUtils.formatter.format(item.price || 0)}
                                </label>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="box-shopcart-bottom">
                    <div className="content-left">
                        <div className="wrap-voucher">
                            <img
                                width="20"
                                height="20"
                                style={{ marginLeft: '-3px' }}
                                src={storeVoucherLogo}
                                alt="Voucher"
                            />
                            <span className="name-easier">Eiser voucher</span>
                            <span
                                onClick={() => setIsOpenModal(true)}
                                className="choose-voucher"
                                style={{ cursor: 'pointer' }}
                            >
                                Chọn Hoặc Nhập Mã
                            </span>
                            {dataVoucher?.voucherData && (
                                <span className="choose-voucher">
                                    Mã voucher: {dataVoucher.voucherData.codeVoucher}
                                </span>
                            )}
                        </div>
                    </div>
                    <div className="content-right">
                        <div className="wrap-price">
                            <span className="text-total">
                                Tổng thanh toán ({dataCart.length} sản phẩm):{' '}
                            </span>
                            <span className="text-price">
                                {CommonUtils.formatter.format(totalPayment)}
                            </span>
                        </div>
                        <div className="checkout_btn_inner">
                            <button
                                type="button"
                                onClick={handleOpenAddressUserModal}
                                className="main_btn"
                                style={{ border: 'none', cursor: 'pointer' }}
                            >
                                Đi đến thanh toán
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <VoucherModal
                closeModalFromVoucherItem={() => setIsOpenModal(false)}
                price={subtotal + (Number(priceShip) || 0)}
                isOpenModal={isOpenModal}
                closeModal={() => setIsOpenModal(false)}
                id={user?.id}
            />
            <AddressUsersModal
                sendDataFromModalAddress={sendDataFromModalAddress}
                isOpenModal={isOpenModalAddressUser}
                closeModaAddressUser={() => setIsOpenModalAddressUser(false)}
            />
        </section>
    );
}

export default ShopCartPage;
