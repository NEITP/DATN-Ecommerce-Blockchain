import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { createNewReceiptService, getAllSupplier, getAllProductAdmin } from '../../../services/userService';
import { safeParseUser } from '../../../utils/CommonUtils';

const AddReceipt = () => {
    const navigate = useNavigate();
    const [dataSupplier, setDataSupplier] = useState([]);
    const [dataProduct, setDataProduct] = useState([]);
    const [dataProductDetail, setDataProductDetail] = useState([]);
    const [dataProductDetailSize, setDataProductDetailSize] = useState([]);

    const [supplierId, setSupplierId] = useState('');
    const [productId, setProductId] = useState('');
    const [productDetailId, setProductDetailId] = useState('');
    const [productDetailSizeId, setProductDetailSizeId] = useState('');
    const [quantity, setQuantity] = useState(1);
    const [price, setPrice] = useState(0);

    useEffect(() => {
        const init = async () => {
            const [supRes, prodRes] = await Promise.all([
                getAllSupplier({ limit: '', offset: '', keyword: '' }),
                getAllProductAdmin({ limit: '', offset: '', keyword: '', categoryId: '', brandId: '' }),
            ]);
            if (supRes?.errCode === 0 && supRes.data?.length > 0) {
                setDataSupplier(supRes.data);
                setSupplierId(supRes.data[0].id);
            }
            if (prodRes?.errCode === 0 && prodRes.data?.length > 0) {
                setDataProduct(prodRes.data);
                const firstProd = prodRes.data[0];
                setProductId(firstProd.id);
                const details = firstProd.productDetail || [];
                setDataProductDetail(details);
                if (details.length > 0) {
                    setProductDetailId(details[0].id);
                    const sizes = details[0].productDetailSize || [];
                    setDataProductDetailSize(sizes);
                    if (sizes.length > 0) {
                        setProductDetailSizeId(sizes[0].id);
                    }
                }
            }
        };
        init();
    }, []);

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
        } else {
            setProductDetailId('');
            setDataProductDetailSize([]);
            setProductDetailSizeId('');
        }
    };

    const handleDetailChange = (newDetailId) => {
        setProductDetailId(newDetailId);
        const detail = dataProductDetail.find((d) => String(d.id) === String(newDetailId));
        const sizes = detail?.productDetailSize || [];
        setDataProductDetailSize(sizes);
        setProductDetailSizeId(sizes[0]?.id || '');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const user = safeParseUser();
        if (!supplierId || !productDetailSizeId || Number(quantity) <= 0) {
            toast.error('Vui lòng chọn đầy đủ nhà cung cấp, kích cỡ và số lượng > 0');
            return;
        }
        const res = await createNewReceiptService({
            supplierId,
            userId: user?.id,
            productDetailSizeId,
            quantity: Number(quantity),
            price: Number(price) || 0,
        });
        if (res && res.errCode === 0) {
            toast.success('Tạo phiếu nhập hàng và cộng tồn kho thành công');
            navigate('/admin/list-receipt');
        } else {
            toast.error(res?.errMessage || 'Tạo phiếu nhập thất bại');
        }
    };

    return (
        <div className="container-fluid px-4">
            <h1 className="mt-4">Quản lý nhập hàng</h1>
            <div className="card mb-4">
                <div className="card-header">Tạo mới phiếu nhập hàng</div>
                <div className="card-body">
                    <form onSubmit={handleSubmit}>
                        <div className="row g-3">
                            <div className="col-md-4">
                                <label htmlFor="recSupplier" className="form-label">Nhà cung cấp</label>
                                <select id="recSupplier" className="form-select" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
                                    {dataSupplier.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>
                            </div>
                            <div className="col-md-4">
                                <label htmlFor="recProduct" className="form-label">Sản phẩm</label>
                                <select id="recProduct" className="form-select" value={productId} onChange={(e) => handleProductChange(e.target.value)}>
                                    {dataProduct.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                                </select>
                            </div>
                            <div className="col-md-4">
                                <label htmlFor="recDetail" className="form-label">Phân loại</label>
                                <select id="recDetail" className="form-select" value={productDetailId} onChange={(e) => handleDetailChange(e.target.value)}>
                                    {dataProductDetail.map((d) => <option key={d.id} value={d.id}>{d.nameDetail}</option>)}
                                </select>
                            </div>
                            <div className="col-md-4">
                                <label htmlFor="recSize" className="form-label">Kích cỡ (Tồn hiện tại)</label>
                                <select id="recSize" className="form-select" value={productDetailSizeId} onChange={(e) => setProductDetailSizeId(e.target.value)}>
                                    {dataProductDetailSize.map((sz) => (
                                        <option key={sz.id} value={sz.id}>
                                            {sz.sizeData?.value || sz.sizeId} (Tồn: {sz.stock ?? 0})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="col-md-4">
                                <label htmlFor="recQty" className="form-label">Số lượng nhập</label>
                                <input id="recQty" type="number" min={1} className="form-control" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
                            </div>
                            <div className="col-md-4">
                                <label htmlFor="recPrice" className="form-label">Đơn giá nhập (VNĐ)</label>
                                <input id="recPrice" type="number" min={0} className="form-control" value={price} onChange={(e) => setPrice(e.target.value)} required />
                            </div>
                        </div>
                        <button type="submit" className="btn btn-primary mt-3">Lưu phiếu nhập</button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default AddReceipt;
