import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { toast } from 'react-toastify';
import { Link, useParams } from 'react-router-dom';
import moment from 'moment';
import './OrderUser.scss';
import { getAllOrdersByUser, updateStatusOrderService } from '../../services/orderService';
import CommonUtils, { getOrderTotal, getOrderUnitPrice, resolveImageUrl } from '../../utils/CommonUtils';
import { buildOrderTimelineSteps, ORDER_FILTER_TABS } from '../../utils/orderTracking';

function formatStepTime(ts) {
    if (!ts) return '';
    const parsed = moment(ts);
    return parsed.isValid() ? parsed.format('DD/MM HH:mm') : '';
}

function OrderUser(props) {
    const { id: paramId } = useParams();
    const userId = paramId || props.id;
    const [dataOrder, setDataOrder] = useState([]);
    const [activeTab, setActiveTab] = useState('ALL');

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
            orderArray.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            setDataOrder(orderArray);
        }
    }, [userId]);

    useEffect(() => {
        loadDataOrder();
    }, [loadDataOrder]);

    const filteredOrders = useMemo(() => {
        if (activeTab === 'ALL') return dataOrder;
        return dataOrder.filter((o) => o.statusId === activeTab);
    }, [dataOrder, activeTab]);

    const tabCounts = useMemo(() => {
        const counts = { ALL: dataOrder.length };
        for (const o of dataOrder) {
            counts[o.statusId] = (counts[o.statusId] || 0) + 1;
        }
        return counts;
    }, [dataOrder]);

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

    return (
        <div className="container container-list-order rounded mt-4 mb-5">
            <div className="row">
                <div className="col-md-12">
                    <div className="box-nav-order" role="tablist" aria-label="Lọc trạng thái đơn hàng">
                        {ORDER_FILTER_TABS.map((tab) => {
                            const count = tabCounts[tab.code] || 0;
                            const isActive = activeTab === tab.code;
                            return (
                                <button
                                    key={tab.code}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    className={`nav-item-order${isActive ? ' active' : ''}`}
                                    onClick={() => setActiveTab(tab.code)}
                                >
                                    <span>
                                        {tab.label} ({count})
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {filteredOrders.length > 0 ? (
                        filteredOrders.map((orderItem, index) => {
                            const orderFinalTotal = getOrderTotal(orderItem);
                            const isPaid = orderItem.paymentStatus != null
                                ? orderItem.paymentStatus === 'PAID'
                                : Number(orderItem.isPaymentOnline ?? orderItem.isPaymentOnlien ?? 0) === 1;
                            const steps = buildOrderTimelineSteps(orderItem);

                            return (
                                <div key={orderItem.id || index} className="mb-4 order-card-shell">
                                    <div className="box-list-order">
                                        <div className="content-top">
                                            <div className="content-left">
                                                <div className="label-favorite">Đơn #{orderItem.id}</div>
                                                <span className="label-name-shop">Eiser shop</span>
                                                <div className="view-shop">
                                                    <i className="fas fa-store" aria-hidden="true" />
                                                    <Link style={{ color: 'inherit', marginLeft: '4px' }} to="/shop">
                                                        Xem shop
                                                    </Link>
                                                </div>
                                                {orderItem.paymentMethod && (
                                                    <span className="order-pay-chip">{orderItem.paymentMethod}</span>
                                                )}
                                            </div>
                                            <div className="content-right">
                                                {orderItem.statusOrderData?.value}
                                                {isPaid ? ' | Đã thanh toán' : ''}
                                            </div>
                                        </div>

                                        <ol className="order-journey" aria-label={`Hành trình đơn hàng #${orderItem.id}`}>
                                            {steps.map((step) => (
                                                <li key={step.code} className={`journey-step is-${step.state}`}>
                                                    <span className="step-node" aria-hidden="true">
                                                        <i className={`fas ${step.icon}`} />
                                                    </span>
                                                    <span className="step-label">{step.label}</span>
                                                    <span className="step-time">
                                                        {formatStepTime(step.timestamp) || '—'}
                                                    </span>
                                                </li>
                                            ))}
                                        </ol>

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
                                                            {CommonUtils.formatter.format(getOrderUnitPrice(detail))}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                    </div>

                                    <div className="content-bottom">
                                        <div className="up">
                                            <i className="fas fa-shield-alt text-success me-1" aria-hidden="true" />
                                            <span>Tổng số tiền: </span>
                                            <span className="name">
                                                {CommonUtils.formatter.format(orderFinalTotal)}
                                            </span>
                                        </div>
                                        <div className="down">
                                            {orderItem.statusId === 'S3' && !isPaid && (
                                                <div
                                                    className="btn-buy"
                                                    role="button"
                                                    tabIndex={0}
                                                    onClick={() => handleCancelOrder(orderItem)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter' || e.key === ' ') handleCancelOrder(orderItem);
                                                    }}
                                                >
                                                    Hủy đơn
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="text-center py-5 text-muted">
                            {activeTab === 'ALL'
                                ? 'Bạn chưa có đơn hàng nào.'
                                : 'Không có đơn hàng nào ở trạng thái này.'}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default OrderUser;
