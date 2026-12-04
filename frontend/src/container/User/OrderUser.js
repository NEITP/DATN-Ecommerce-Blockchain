import React, { useEffect, useState, useCallback } from 'react';
import { toast } from 'react-toastify';
import { Link, useParams } from 'react-router-dom';
import './OrderUser.scss';
import { getAllOrdersByUser, updateStatusOrderService } from '../../services/orderService';
import CommonUtils, { calculateDiscountedPrice, resolveImageUrl } from '../../utils/CommonUtils';

function OrderUser(props) {
    const { id: paramId } = useParams();
    const userId = paramId || props.id;
    const [dataOrder, setDataOrder] = useState([]);

    const loadDataOrder = useCallback(async () => {
        if (!userId) return;
        const order = await getAllOrdersByUser(userId);
        if (order && order.errCode === 0 && Array.isArray(order.data)) {
            const orderArray = [];
            for (let i = 0; i < order.data.length; i += 1) {
                if (Array.isArray(order.data[i].order)) {
                    orderArray.push(...order.data[i].order);
                } else if (order.data[i]?.id) {
                    orderArray.push(order.data[i]);
                }
            }
            setDataOrder(orderArray);
        }
    }, [userId]);

    useEffect(() => {
        loadDataOrder();
    }, [loadDataOrder]);

    const handleCancelOrder = async (data) => {
        const res = await updateStatusOrderService({
            id: data.id,
            statusId: 'S7',
            dataOrder: data,
        });
        if (res && res.errCode === 0) {
            toast.success('Hủy đơn hàng thành công');
            loadDataOrder();
        } else {
            toast.error(res?.errMessage || 'Không thể hủy đơn hàng');
        }
    };

    const handleReceivedOrder = async (orderId) => {
        const res = await updateStatusOrderService({
            id: orderId,
            statusId: 'S6',
        });
        if (res && res.errCode === 0) {
            toast.success('Đã xác nhận nhận hàng');
            loadDataOrder();
        } else {
            toast.error(res?.errMessage || 'Cập nhật thất bại');
        }
    };

    return (
        <div className="container container-list-order rounded mt-4 mb-5">
            <div className="row">
                <div className="col-md-12">
                    <div className="box-nav-order">
                        <span className="nav-item-order active">
                            <span>Tất cả đơn hàng ({dataOrder.length})</span>
                        </span>
                    </div>

                    {dataOrder.length > 0 ? (
                        dataOrder.map((orderItem, index) => {
                            // Reset orderTotal per order (fixes cumulative price bug!)
                            const orderSubtotal = (orderItem.orderDetail || []).reduce((sum, detail) => {
                                const unitPrice = Number(detail?.productDetail?.discountPrice) || 0;
                                const qty = Number(detail?.quantity) || 0;
                                return sum + unitPrice * qty;
                            }, 0);

                            const shipPrice = Number(orderItem?.typeShipData?.price) || 0;
                            const discountedSubtotal =
                                orderItem?.voucherData?.id
                                    ? calculateDiscountedPrice(orderSubtotal, orderItem.voucherData)
                                    : orderSubtotal;
                            const orderFinalTotal = Math.max(0, discountedSubtotal + shipPrice);
                            const isOnlinePaid = Number(
                                orderItem.isPaymentOnline ?? orderItem.isPaymentOnlien ?? 0
                            ) === 1;

                            return (
                                <div key={orderItem.id || index} className="mb-4">
                                    <div className="box-list-order">
                                        <div className="content-top">
                                            <div className="content-left">
                                                <div className="label-favorite">Yêu thích</div>
                                                <span className="label-name-shop">Eiser shop</span>
                                                <div className="view-shop">
                                                    <i className="fas fa-store" />
                                                    <Link style={{ color: 'black', marginLeft: '4px' }} to="/shop">
                                                        Xem shop
                                                    </Link>
                                                </div>
                                            </div>
                                            <div className="content-right">
                                                {orderItem.statusOrderData?.value}
                                                {isOnlinePaid ? ' | Đã thanh toán' : ''}
                                            </div>
                                        </div>

                                        {Array.isArray(orderItem.orderDetail) &&
                                            orderItem.orderDetail.map((detail, detailIdx) => (
                                                <div key={detail.id || detailIdx} className="content-center">
                                                    <div className="box-item-order">
                                                        <img
                                                            src={resolveImageUrl(detail.productImage?.[0]?.image)}
                                                            alt={detail.product?.name || 'Sản phẩm'}
                                                        />
                                                        <div className="box-des">
                                                            <span className="name">{detail.product?.name}</span>
                                                            <span className="type">
                                                                Phân loại hàng: {detail.productDetail?.nameDetail} |{' '}
                                                                {detail.productDetailSize?.sizeData?.value}
                                                            </span>
                                                            <span>x{detail.quantity}</span>
                                                        </div>
                                                        <div className="box-price">
                                                            {CommonUtils.formatter.format(
                                                                detail.productDetail?.discountPrice || 0
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                    </div>

                                    <div className="content-bottom">
                                        <div className="up">
                                            <i className="fas fa-shield-alt text-danger me-1" />
                                            <span>Tổng số tiền: </span>
                                            <span className="name">
                                                {CommonUtils.formatter.format(orderFinalTotal)}
                                            </span>
                                        </div>
                                        <div className="down">
                                            {orderItem.statusId === 'S3' && !isOnlinePaid && (
                                                <div
                                                    className="btn-buy"
                                                    onClick={() => handleCancelOrder(orderItem)}
                                                >
                                                    Hủy đơn
                                                </div>
                                            )}
                                            {orderItem.statusId === 'S5' && (
                                                <div
                                                    className="btn-buy"
                                                    onClick={() => handleReceivedOrder(orderItem.id)}
                                                >
                                                    Đã nhận hàng
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="text-center py-5 text-muted">
                            Bạn chưa có đơn hàng nào.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default OrderUser;
