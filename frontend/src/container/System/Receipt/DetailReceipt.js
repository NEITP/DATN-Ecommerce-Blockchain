import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
    getDetailReceiptByIdService,
    createNewReceiptDetailService,
    getAllProductAdmin,
} from '../../../services/userService';
import CommonUtils from '../../../utils/CommonUtils';

const DetailReceipt = () => {
    const { id } = useParams();
    const [receiptDetail, setReceiptDetail] = useState([]);
    const [dataProduct, setDataProduct] = useState([]);
    const [dataProductDetail, setDataProductDetail] = useState([]);
    const [dataProductDetailSize, setDataProductDetailSize] = useState([]);
    const [productId, setProductId] = useState('');
    const [productDetailId, setProductDetailId] = useState('');
    const [productDetailSizeId, setProductDetailSizeId] = useState('');
    const [quantity, setQuantity] = useState(1);
    const [price, setPrice] = useState(0);

    const loadDetail = useCallback(async () => {
        if (!id) return;
        const res = await getDetailReceiptByIdService(id);
        if (res && res.errCode === 0 && res.data) {
            setReceiptDetail(res.data.receiptDetail || []);
        }
    }, [id]);

    useEffect(() => {
        loadDetail();
        getAllProductAdmin({ limit: '', offset: '', keyword: '', categoryId: '', brandId: '' }).then((prodRes) => {
            if (prodRes?.errCode === 0 && prodRes.data?.length > 0) {
                setDataProduct(prodRes.data);
                const first = prodRes.data[0];
                setProductId(first.id);
                const details = first.productDetail || [];
                setDataProductDetail(details);
                if (details.length > 0) {
                    setProductDetailId(details[0].id);
                    const sizes = details[0].productDetailSize || [];
                    setDataProductDetailSize(sizes);
                    if (sizes.length > 0) setProductDetailSizeId(sizes[0].id);
                }
            }
        });
    }, [loadDetail]);

    const handleProductChange = (newProdId) => {
        setProductId(newProdId);
        const prod = dataProduct.find((p) => String(p.id) === String(newProdId));
        const details = prod?.productDetail || [];
        setDataProductDetail(details);
        if (details.length > 0) {
            setProductDetailId(details[0].id);
            const sizes = details[0].productDetailSize || [];
            setDataProductDetailSize(sizes);
            setProductDetailSizeId(sizes[0]?.id || '');
        }
    };

    const handleDetailChange = (newDetailId) => {
        setProductDetailId(newDetailId);
        const detail = dataProductDetail.find((d) => String(d.id) === String(newDetailId));
        const sizes = detail?.productDetailSize || [];
        setDataProductDetailSize(sizes);
        setProductDetailSizeId(sizes[0]?.id || '');
    };

    const handleAddDetail = async (e) => {
        e.preventDefault();
        const res = await createNewReceiptDetailService({
            receiptId: id,
            productDetailSizeId,
            quantity: Number(quantity),
            price: Number(price) || 0,
        });
        if (res && res.errCode === 0) {
            toast.success('Thêm chi tiết nhập hàng thành công');
            loadDetail();
        } else {
            toast.error(res?.errMessage || 'Thêm thất bại');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Chi tiết phiếu nhập #{id}</h1>
            <div className="card mb-4">
                <div className="card-header">Thêm sản phẩm vào phiếu nhập</div>
                <div className="card-body">
                    <form onSubmit={handleAddDetail}>
                        <div className="row g-3">
                            <div className="col-md-3">
                                <label className="form-label">Sản phẩm</label>
                                <select className="form-select" value={productId} onChange={(e) => handleProductChange(e.target.value)}>
                                    {dataProduct.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                                </select>
                            </div>
                            <div className="col-md-3">
                                <label className="form-label">Phân loại</label>
                                <select className="form-select" value={productDetailId} onChange={(e) => handleDetailChange(e.target.value)}>
                                    {dataProductDetail.map((d) => <option key={d.id} value={d.id}>{d.nameDetail}</option>)}
                                </select>
                            </div>
                            <div className="col-md-2">
                                <label className="form-label">Kích cỡ</label>
                                <select className="form-select" value={productDetailSizeId} onChange={(e) => setProductDetailSizeId(e.target.value)}>
                                    {dataProductDetailSize.map((sz) => <option key={sz.id} value={sz.id}>{sz.sizeData?.value || sz.sizeId}</option>)}
                                </select>
                            </div>
                            <div className="col-md-2">
                                <label className="form-label">Số lượng</label>
                                <input type="number" min={1} className="form-control" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
                            </div>
                            <div className="col-md-2">
                                <label className="form-label">Đơn giá</label>
                                <input type="number" min={0} className="form-control" value={price} onChange={(e) => setPrice(e.target.value)} required />
                            </div>
                        </div>
                        <button type="submit" className="btn btn-primary mt-3">Thêm dòng nhập</button>
                    </form>
                </div>
            </div>

            <div className="card mb-4">
                <div className="card-header">Danh sách sản phẩm trong phiếu</div>
                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-bordered" width="100%" cellSpacing="0">
                            <thead className="table-light">
                                <tr>
                                    <th>STT</th>
                                    <th>Mã biến thể (Size ID)</th>
                                    <th>Tên sản phẩm</th>
                                    <th>Số lượng</th>
                                    <th>Đơn giá</th>
                                </tr>
                            </thead>
                            <tbody>
                                {receiptDetail.map((item, idx) => (
                                    <tr key={item.id || idx}>
                                        <td>{idx + 1}</td>
                                        <td>{item.productDetailSizeId}</td>
                                        <td>
                                            {item.productData?.name
                                                ? `${item.productData.name} - ${item.productDetailData?.nameDetail || ''} - ${item.productDetailSizeData?.sizeData?.value || ''}`
                                                : `Sản phẩm #${item.productDetailSizeId}`}
                                        </td>
                                        <td>{item.quantity}</td>
                                        <td>{CommonUtils.formatter.format(Number(item.price) || 0)}</td>
                                    </tr>
                                ))}
                                {receiptDetail.length === 0 && (
                                    <tr><td colSpan={5} className="text-center text-muted">Chưa có chi tiết nhập hàng.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DetailReceipt;
