import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { getDetailOrder, updateStatusOrderService } from '../../../services/userService';
import CommonUtils, { resolveImageUrl } from '../../../utils/CommonUtils';

const DetailOrder = () => {
    const { id } = useParams();
    const [dataOrder, setDataOrder] = useState(null);

    const loadOrder = useCallback(async () => {
        if (!id) return;
        const res = await getDetailOrder(id);
        if (res && res.errCode === 0 && res.data) {
            setDataOrder(res.data);
        }
    }, [id]);

    useEffect(() => {
        loadOrder();
    }, [loadOrder]);

    const handleUpdateStatus = async (statusId) => {
        const res = await updateStatusOrderService({ id: dataOrder.id, statusId });
        if (res && res.errCode === 0) {
            toast.success('Cập nhật trạng thái đơn hàng thành công');
            loadOrder();
        } else {
            toast.error(res?.errMessage || 'Cập nhật thất bại');
        }
    };

    if (!dataOrder) {
        return <div className="container-fluid px-4 py-4">Đang tải chi tiết đơn hàng...</div>;
    }

    const items = dataOrder.orderDetail || [];
    const itemsSubtotal = items.reduce((sum, item) => sum + (Number(item.realPrice) || 0) * (Number(item.quantity) || 0), 0);
    const shippingFee = Number(dataOrder.shippingFee ?? dataOrder.typeShipData?.price ?? 0);
    const finalTotal =
        dataOrder.totalPrice != null
            ? Number(dataOrder.totalPrice)
            : CommonUtils.calculateDiscountedPrice(itemsSubtotal, dataOrder) + shippingFee;
    const isOnline = Boolean(dataOrder.isPaymentOnline || dataOrder.isPaymentOnlien);

    return (
        <div className="container-fluid px-4">
            <div className="d-flex justify-content-between align-items-center mt-4 mb-3">
                <h1 className="mb-0">Chi tiết đơn hàng #{dataOrder.id}</h1>
                <Link to="/admin/list-order" className="btn btn-outline-secondary">Quay lại danh sách</Link>
            </div>

            <div className="row g-3 mb-4">
                <div className="col-md-6">
                    <div className="card h-100">
                        <div className="card-header">Thông tin nhận hàng</div>
                        <div className="card-body">
                            <p className="mb-1"><strong>Người nhận:</strong> {dataOrder.addressUser?.shipName || '-'}</p>
                            <p className="mb-1"><strong>Số điện thoại:</strong> {dataOrder.addressUser?.shipPhonenumber || '-'}</p>
                            <p className="mb-1"><strong>Email:</strong> {dataOrder.addressUser?.shipEmail || '-'}</p>
                            <p className="mb-1"><strong>Địa chỉ:</strong> {dataOrder.addressUser?.shipAdress || '-'}</p>
                            <p className="mb-0"><strong>Ghi chú:</strong> {dataOrder.note || 'Không có'}</p>
                        </div>
                    </div>
                </div>
                <div className="col-md-6">
                    <div className="card h-100">
                        <div className="card-header">Trạng thái & Thanh toán</div>
                        <div className="card-body">
                            <p className="mb-1"><strong>Trạng thái đơn:</strong> <span className="badge bg-info text-dark">{dataOrder.statusOrderData?.value || dataOrder.statusId}</span></p>
                            <p className="mb-1"><strong>Hình thức:</strong> {dataOrder.paymentMethod || (isOnline ? 'Thanh toán trực tuyến' : 'Thanh toán khi nhận hàng (COD)')}</p>
                            <p className="mb-1"><strong>Trạng thái thanh toán:</strong> {dataOrder.paymentStatus || (isOnline ? 'PAID' : 'UNPAID')}</p>
                            <p className="mb-1"><strong>Vận chuyển:</strong> {dataOrder.typeShipData?.type} ({CommonUtils.formatter.format(shippingFee)})</p>
                            <p className="mb-0 fs-5 text-danger"><strong>Tổng cộng:</strong> {CommonUtils.formatter.format(finalTotal)}</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="card mb-4">
                <div className="card-header">Danh sách sản phẩm</div>
                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-bordered align-middle">
                            <thead className="table-light">
                                <tr>
                                    <th>STT</th>
                                    <th>Hình ảnh</th>
                                    <th>Sản phẩm</th>
                                    <th>Đơn giá</th>
                                    <th>Số lượng</th>
                                    <th>Thành tiền</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item, idx) => {
                                    const imgUrl = item.productImage?.[0]?.image;
                                    const lineTotal = (Number(item.realPrice) || 0) * (Number(item.quantity) || 0);
                                    return (
                                        <tr key={item.id || idx}>
                                            <td>{idx + 1}</td>
                                            <td>
                                                {imgUrl && (
                                                    <img
                                                        src={resolveImageUrl(imgUrl)}
                                                        alt={item.product?.name || 'Product'}
                                                        style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '4px' }}
                                                    />
                                                )}
                                            </td>
                                            <td>
                                                <div><strong>{item.product?.name}</strong></div>
                                                <small className="text-muted">
                                                    {item.productDetail?.nameDetail} - Size: {item.productDetailSize?.sizeData?.value}
                                                </small>
                                            </td>
                                            <td>{CommonUtils.formatter.format(Number(item.realPrice) || 0)}</td>
                                            <td>{item.quantity}</td>
                                            <td>{CommonUtils.formatter.format(lineTotal)}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <div className="d-flex flex-wrap gap-2 mt-3">
                        {dataOrder.statusId === 'S3' && (
                            <>
                                <button type="button" className="btn btn-primary" onClick={() => handleUpdateStatus('S4')}>
                                    Xác nhận đơn hàng
                                </button>
                                <button type="button" className="btn btn-danger" onClick={() => handleUpdateStatus('S7')}>
                                    Hủy đơn hàng
                                </button>
                            </>
                        )}
                        {dataOrder.statusId === 'S4' && (
                            <button type="button" className="btn btn-warning" onClick={() => handleUpdateStatus('S5')}>
                                Chuyển sang đang giao hàng
                            </button>
                        )}
                        {dataOrder.statusId === 'S5' && (
                            <button type="button" className="btn btn-success" onClick={() => handleUpdateStatus('S6')}>
                                Xác nhận đã giao thành công
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DetailOrder;
