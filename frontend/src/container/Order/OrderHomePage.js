import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate, useParams } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
    getAllAddressUserByUserIdService,
    createNewAddressUserrService,
    getAllTypeShip,
    createNewOrderService,
    paymentOrderService,
} from '../../services/userService';
import './OrderHomePage.scss';
import AddressUsersModal from '../ShopCart/AdressUserModal';
import { ChooseTypeShipStart, getItemCartStart } from '../../action/ShopCartAction';
import { toast } from 'react-toastify';
import ShopCartItem from '../../component/ShopCart/ShopCartItem';
import VoucherModal from '../ShopCart/VoucherModal';
import CommonUtils, { calculateDiscountedPrice } from '../../utils/CommonUtils';

const storeVoucherLogo = '/resources/img/storeVoucher.png';

function OrderHomePage() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { userId } = useParams();

    const [dataAddressUser, setDataAddressUser] = useState([]);
    const [addressUserId, setAddressUserId] = useState('');
    const [priceShip, setPriceShip] = useState(0);
    const [stt, setStt] = useState(0);
    const [isChangeAddress, setIsChangeAddress] = useState(false);
    const [isOpenModalAddressUser, setIsOpenModalAddressUser] = useState(false);
    const [isOpenModal, setIsOpenModal] = useState(false);
    const [typeShip, setTypeShip] = useState([]);
    const [activeTypePayment, setActiveTypePayment] = useState(1);
    const [activeTypeOnlPayment, setActiveTypeOnlPayment] = useState(1);
    const [note, setNote] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const dataCart = useSelector((state) => state.shopcart.listCartItem || []);
    const dataVoucher = useSelector((state) => state.shopcart.dataVoucher || {});
    const dataTypeShip = useSelector((state) => state.shopcart.dataTypeShip || {});

    const loadDataAddress = async (uid) => {
        const res = await getAllAddressUserByUserIdService(uid);
        if (res && res.errCode === 0 && Array.isArray(res.data)) {
            setDataAddressUser(res.data);
            if (res.data.length > 0) {
                setAddressUserId(res.data[0].id);
                setStt(0);
            }
        }
    };

    useEffect(() => {
        if (userId) {
            dispatch(getItemCartStart(userId));
            loadDataAddress(userId);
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
    }, [userId, dispatch]);

    const sendDataFromModalAddress = async (data) => {
        setIsOpenModalAddressUser(false);
        const res = await createNewAddressUserrService({
            shipName: data.shipName,
            shipAdress: data.shipAdress,
            shipEmail: data.shipEmail,
            shipPhonenumber: data.shipPhonenumber,
            userId,
        });
        if (res && res.errCode === 0) {
            toast.success('Thêm địa chỉ thành công!');
            await loadDataAddress(userId);
        } else {
            toast.error(res?.errMessage || 'Thêm địa chỉ thất bại');
        }
    };

    const handleChooseAddress = (id, index) => {
        setAddressUserId(id);
        setStt(index);
    };

    const handleChooseTypeShip = (item) => {
        dispatch(ChooseTypeShipStart(item));
        setPriceShip(Number(item.price) || 0);
    };

    const subtotal = dataCart.reduce((sum, item) => {
        const unitPrice = Number(item?.productDetail?.discountPrice) || 0;
        const qty = Number(item?.quantity) || 0;
        return sum + unitPrice * qty;
    }, 0);

    const discountedSubtotal =
        dataVoucher && dataVoucher.voucherData
            ? calculateDiscountedPrice(subtotal, dataVoucher)
            : subtotal;
    const discountAmount = Math.max(0, subtotal - discountedSubtotal);
    const finalTotal = Math.max(0, discountedSubtotal + (Number(priceShip) || 0));

    const handleSaveOrder = async () => {
        if (!addressUserId) {
            toast.error('Vui lòng chọn hoặc thêm địa chỉ nhận hàng');
            return;
        }
        if (!dataTypeShip || !dataTypeShip.id) {
            toast.error('Vui lòng chọn đơn vị vận chuyển');
            return;
        }
        if (!dataCart || dataCart.length === 0) {
            toast.error('Giỏ hàng của bạn đang trống');
            return;
        }

        // Server-authoritative payload: send ONLY item IDs and quantities; server computes all prices!
        const items = dataCart.map((item) => ({
            productDetailSizeId: item.productdetailsizeId || item.productdetailsizeData?.id,
            quantity: Number(item.quantity),
        }));

        const checkoutPayload = {
            addressUserId,
            typeShipId: dataTypeShip.id,
            voucherId: dataVoucher?.voucherId || null,
            note,
            items,
        };

        setSubmitting(true);
        try {
            if (activeTypePayment === 0) {
                // Cash on Delivery (COD)
                const res = await createNewOrderService(checkoutPayload);
                if (res && res.errCode === 0) {
                    toast.success('Đặt hàng thành công!');
                    dispatch(getItemCartStart(userId));
                    setTimeout(() => {
                        navigate(`/user/order/${userId}`);
                    }, 1200);
                } else {
                    toast.error(res?.errMessage || 'Đặt hàng thất bại');
                }
            } else if (activeTypeOnlPayment === 1) {
                // PayPal server-authoritative checkout
                const res = await paymentOrderService(checkoutPayload);
                if (res && res.errCode === 0 && res.link) {
                    if (res.orderId) {
                        sessionStorage.setItem('pendingPaypalOrderId', String(res.orderId));
                    }
                    window.location.href = res.link;
                } else {
                    toast.error(res?.errMessage || 'Không thể khởi tạo thanh toán PayPal');
                }
            } else {
                // VNPay bank selection page (passes checkoutPayload in Router state, never localStorage)
                navigate('/payment/vnpay', {
                    state: {
                        checkoutPayload,
                        displayTotal: finalTotal,
                    },
                });
            }
        } finally {
            setSubmitting(false);
        }
    };

    const selectedAddress = dataAddressUser[stt] || dataAddressUser[0];

    return (
        <>
            <div className="wrap-order">
                <div className="wrap-heading-order">
                    <NavLink to="/" className="navbar-brand logo_h">
                        <img src="/resources/img/logo.png" alt="Eiser Shop" />
                    </NavLink>
                    <span>Thanh Toán</span>
                </div>

                <div className="wrap-address-order">
                    <div className="border-top-address-order" />
                    <div className="wrap-content-address">
                        <div className="content-up">
                            <div className="content-left">
                                <i className="fas fa-map-marker-alt" />
                                <span>Địa Chỉ Nhận Hàng</span>
                            </div>
                            {isChangeAddress && (
                                <div className="content-right">
                                    <div
                                        className="wrap-add-address"
                                        style={{ cursor: 'pointer' }}
                                        onClick={() => setIsOpenModalAddressUser(true)}
                                    >
                                        <i className="fas fa-plus" />
                                        <span>Thêm địa chỉ mới</span>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="content-down">
                            {!isChangeAddress ? (
                                selectedAddress ? (
                                    <>
                                        <div className="content-left">
                                            <span>
                                                {selectedAddress.shipName} ({selectedAddress.shipPhonenumber})
                                            </span>
                                        </div>
                                        <div className="content-center">
                                            <span>{selectedAddress.shipAdress}</span>
                                        </div>
                                    </>
                                ) : (
                                    <div className="content-left">
                                        <span className="text-muted">Chưa có địa chỉ nhận hàng</span>
                                    </div>
                                )
                            ) : (
                                <div>
                                    {dataAddressUser.map((item, index) => (
                                        <div key={item.id || index} className="form-check">
                                            <input
                                                className="form-check-input"
                                                checked={item.id === addressUserId}
                                                onChange={() => handleChooseAddress(item.id, index)}
                                                type="radio"
                                                name="addressRadios"
                                                id={`addressRadios${index}`}
                                            />
                                            <label
                                                className="form-check-label wrap-radio-address"
                                                htmlFor={`addressRadios${index}`}
                                            >
                                                <div className="content-left">
                                                    <span>
                                                        {item.shipName} ({item.shipPhonenumber})
                                                    </span>
                                                </div>
                                                <div className="content-center">
                                                    <span>{item.shipAdress}</span>
                                                </div>
                                            </label>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="content-right">
                                <span className="text-default">Mặc định</span>
                                {!isChangeAddress && (
                                    <span
                                        onClick={() => setIsChangeAddress(true)}
                                        className="text-change"
                                        style={{ cursor: 'pointer' }}
                                    >
                                        Thay đổi
                                    </span>
                                )}
                            </div>
                        </div>

                        {isChangeAddress && (
                            <div className="box-action">
                                <div
                                    onClick={() => setIsChangeAddress(false)}
                                    className="wrap-back"
                                    style={{ cursor: 'pointer' }}
                                >
                                    <span>Trở về</span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="wrap-order-item">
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
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {dataCart.map((item, index) => {
                                                const name = `${item.productData?.name || ''} - ${item.productDetail?.nameDetail || ''} - ${item.productdetailsizeData?.sizeData?.value || ''}`;
                                                return (
                                                    <ShopCartItem
                                                        key={item.id || index}
                                                        isOrder={true}
                                                        id={item.id}
                                                        userId={userId}
                                                        productdetailsizeId={item.productdetailsizeData?.id}
                                                        name={name}
                                                        price={item.productDetail?.discountPrice || 0}
                                                        quantity={item.quantity}
                                                        image={item.productDetailImage?.[0]?.image}
                                                    />
                                                );
                                            })}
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
                                                name="typeshipRadios"
                                                id={`typeshipRadios${index}`}
                                                onChange={() => handleChooseTypeShip(item)}
                                            />
                                            <label
                                                className="form-check-label"
                                                htmlFor={`typeshipRadios${index}`}
                                            >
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
                                            Chọn Mã
                                        </span>
                                        {dataVoucher?.voucherData && (
                                            <span className="choose-voucher">
                                                Mã voucher: {dataVoucher.voucherData.codeVoucher}
                                            </span>
                                        )}
                                    </div>
                                    <div className="wrap-note">
                                        <span>Lời Nhắn:</span>
                                        <input
                                            value={note}
                                            onChange={(e) => setNote(e.target.value)}
                                            type="text"
                                            placeholder="Lưu ý cho Người bán..."
                                        />
                                    </div>
                                </div>
                                <div className="content-right">
                                    <div className="wrap-price">
                                        <span className="text-total">
                                            Tổng thanh toán ({dataCart.length} sản phẩm):{' '}
                                        </span>
                                        <span className="text-price">
                                            {CommonUtils.formatter.format(finalTotal)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                </div>

                <div className="wrap-payment">
                    <div className="content-top">
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                            <span>Phương Thức Thanh Toán</span>
                            <div
                                onClick={() => setActiveTypePayment(1)}
                                className={activeTypePayment === 1 ? 'box-type-payment active' : 'box-type-payment'}
                            >
                                Thanh toán Online
                            </div>
                            <div
                                onClick={() => setActiveTypePayment(0)}
                                className={activeTypePayment === 0 ? 'box-type-payment active' : 'box-type-payment'}
                            >
                                Thanh toán khi nhận hàng (COD)
                            </div>
                        </div>
                        {activeTypePayment !== 0 && (
                            <div className="box-payment">
                                <div
                                    onClick={() => setActiveTypeOnlPayment(1)}
                                    className={
                                        activeTypeOnlPayment === 1
                                            ? 'box-type-payment activeOnl'
                                            : 'box-type-payment'
                                    }
                                >
                                    Thanh toán PAYPAL
                                </div>
                                <div
                                    onClick={() => setActiveTypeOnlPayment(2)}
                                    className={
                                        activeTypeOnlPayment === 2
                                            ? 'box-type-payment activeOnl'
                                            : 'box-type-payment'
                                    }
                                >
                                    Thanh toán VNPAY
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="content-bottom">
                        <div className="wrap-bottom">
                            <div className="box-flex">
                                <div className="head">Tổng tiền hàng</div>
                                <div>{CommonUtils.formatter.format(subtotal)}</div>
                            </div>
                            <div className="box-flex">
                                <div className="head">Tổng giảm giá</div>
                                <div>{CommonUtils.formatter.format(discountAmount)}</div>
                            </div>
                            <div className="box-flex">
                                <div className="head">Phí vận chuyển</div>
                                <div>{CommonUtils.formatter.format(priceShip)}</div>
                            </div>
                            <div className="box-flex">
                                <div className="head">Tổng thanh toán:</div>
                                <div className="money">{CommonUtils.formatter.format(finalTotal)}</div>
                            </div>
                            <div className="box-flex">
                                <button
                                    type="button"
                                    disabled={submitting}
                                    onClick={handleSaveOrder}
                                    className="main_btn"
                                    style={{ border: 'none', cursor: 'pointer' }}
                                >
                                    {submitting ? 'Đang xử lý...' : 'Đặt hàng'}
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
                    id={userId}
                />
                <AddressUsersModal
                    sendDataFromModalAddress={sendDataFromModalAddress}
                    isOpenModal={isOpenModalAddressUser}
                    closeModaAddressUser={() => setIsOpenModalAddressUser(false)}
                />
            </div>
            <div style={{ width: '100%', height: '80px', backgroundColor: '#f5f5f5' }} />
        </>
    );
}

export default OrderHomePage;
