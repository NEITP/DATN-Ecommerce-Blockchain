import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { toast } from 'react-toastify';
import { addItemCartStart } from '../../action/ShopCartAction';
import ImageLightbox from '../../components/common/ImageLightbox';
import CommonUtils, { resolveImageUrl } from '../../utils/CommonUtils';
import './InfoDetailProduct.scss';

function InfoDetailProduct({ dataProduct, userId, sendDataFromInforDetail }) {
    const dispatch = useDispatch();
    const [arrDetail, setArrDetail] = useState({});
    const [productDetail, setProductDetail] = useState([]);
    const [selectedDetailIndex, setSelectedDetailIndex] = useState(0);
    const [activeImgIndex, setActiveImgIndex] = useState(0);
    const [isOpen, setIsOpen] = useState(false);
    const [imgPreview, setImgPreview] = useState('');
    const [activeLinkId, setActiveLinkId] = useState('');
    const [quantity, setQuantity] = useState(0);
    const [quantityProduct, setQuantityProduct] = useState(1);

    useEffect(() => {
        const details = dataProduct?.productDetail;
        if (Array.isArray(details) && details.length > 0) {
            const firstDetail = details[0];
            const firstSize = firstDetail?.productDetailSize?.[0];
            setProductDetail(details);
            setSelectedDetailIndex(0);
            setActiveImgIndex(0);
            setArrDetail(firstDetail || {});
            setActiveLinkId(firstSize?.id || '');
            setQuantity(firstSize?.stock ?? 0);
            sendDataFromInforDetail?.(firstSize || {});
        } else {
            setProductDetail([]);
            setArrDetail({});
            setActiveLinkId('');
            setQuantity(0);
        }
    }, [dataProduct, sendDataFromInforDetail]);

    const handleSelectDetail = (event) => {
        const idx = Number(event.target.value);
        const selected = productDetail[idx];
        setSelectedDetailIndex(idx);
        setActiveImgIndex(0);
        setArrDetail(selected || {});
        const firstSize = selected?.productDetailSize?.[0];
        if (firstSize) {
            setActiveLinkId(firstSize.id);
            setQuantity(firstSize.stock ?? 0);
            sendDataFromInforDetail?.(firstSize);
        } else {
            setActiveLinkId('');
            setQuantity(0);
            sendDataFromInforDetail?.({});
        }
    };

    const openPreviewImage = (url) => {
        if (!url) return;
        setImgPreview(url);
        setIsOpen(true);
    };

    const handleClickBoxSize = (sizeItem) => {
        setActiveLinkId(sizeItem.id);
        setQuantity(sizeItem.stock ?? 0);
        sendDataFromInforDetail?.(sizeItem);
    };

    const handleAddShopCart = () => {
        if (!userId) {
            toast.error('Đăng nhập để thêm vào giỏ hàng');
            return;
        }
        if (!activeLinkId) {
            toast.error('Vui lòng chọn kích thước sản phẩm');
            return;
        }
        const qty = Math.max(1, Number(quantityProduct) || 1);
        if (quantity <= 0) {
            toast.error('Sản phẩm hiện đã hết hàng');
            return;
        }
        dispatch(
            addItemCartStart({
                userId,
                productdetailsizeId: activeLinkId,
                quantity: qty,
            })
        );
    };

    const images = Array.isArray(arrDetail?.productImage) ? arrDetail.productImage : [];
    const activeImage = images[activeImgIndex] || images[0];

    return (
        <div className="row s_product_inner">
            <div className="col-lg-6">
                <div className="s_product_img">
                    <div id="carouselExampleIndicators" className="carousel slide">
                        <div>
                            <ol className="carousel-indicators">
                                {images.map((item, index) => (
                                    <li
                                        key={item.id || index}
                                        className={index === activeImgIndex ? 'active' : ''}
                                        style={{ cursor: 'pointer' }}
                                        onClick={() => setActiveImgIndex(index)}
                                    >
                                        <img
                                            height="60"
                                            className="w-100"
                                            style={{ objectFit: 'cover' }}
                                            src={resolveImageUrl(item.image)}
                                            alt={`Ảnh ${index + 1}`}
                                        />
                                    </li>
                                ))}
                            </ol>
                        </div>
                        <div className="carousel-inner">
                            {activeImage ? (
                                <div
                                    onClick={() => openPreviewImage(activeImage.image)}
                                    style={{ cursor: 'pointer' }}
                                    className="carousel-item active"
                                >
                                    <img
                                        className="d-block w-100"
                                        style={{ height: '450px', objectFit: 'cover' }}
                                        src={resolveImageUrl(activeImage.image)}
                                        alt={dataProduct?.name || 'Ảnh sản phẩm'}
                                    />
                                </div>
                            ) : (
                                <div className="d-flex align-items-center justify-content-center bg-light" style={{ height: '450px' }}>
                                    <span className="text-muted">Chưa có hình ảnh</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="col-lg-5 offset-lg-1">
                <div className="s_product_text">
                    <h3>{dataProduct?.name}</h3>
                    <h2>{CommonUtils.formatter.format(arrDetail?.discountPrice || 0)}</h2>
                    <ul className="list">
                        <li>
                            <span className="active">
                                <span>Loại</span> : {dataProduct?.categoryData?.value || ''}
                            </span>
                        </li>
                        <li>
                            <span>
                                <span>Trạng thái</span> : {quantity > 0 ? 'Còn hàng' : 'Hết hàng'}
                            </span>
                        </li>
                        <li>
                            <div className="box-size">
                                <span>Size</span>
                                {Array.isArray(arrDetail?.productDetailSize) &&
                                    arrDetail.productDetailSize.map((item, index) => (
                                        <div
                                            onClick={() => handleClickBoxSize(item)}
                                            key={item.id || index}
                                            className={
                                                item.id === activeLinkId ? 'product-size active' : 'product-size'
                                            }
                                        >
                                            {item.sizeData?.value}
                                        </div>
                                    ))}
                            </div>
                        </li>
                        <li>
                            <span>{quantity} sản phẩm có sẵn</span>
                        </li>
                    </ul>
                    <p>{arrDetail?.description}</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '16px' }}>
                        <div className="product_count">
                            <label htmlFor="qty">Số lượng</label>
                            <input
                                id="qty"
                                type="number"
                                value={quantityProduct}
                                onChange={(event) => setQuantityProduct(Math.max(1, Number(event.target.value) || 1))}
                                min="1"
                            />
                        </div>
                        <div className="form-group mb-0">
                            <label
                                style={{
                                    fontSize: '14px',
                                    color: '#797979',
                                    fontFamily: '"Roboto",sans-serif',
                                    marginRight: '8px',
                                }}
                                htmlFor="productTypeSelect"
                            >
                                Loại sản phẩm
                            </label>
                            <select
                                id="productTypeSelect"
                                value={selectedDetailIndex}
                                onChange={handleSelectDetail}
                                className="sorting"
                                name="type"
                                style={{ outline: 'none', border: '1px solid #eee', padding: '4px 8px' }}
                            >
                                {productDetail.map((item, index) => (
                                    <option key={item.id || index} value={index}>
                                        {item.nameDetail}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="card_area mt-3">
                        <button
                            type="button"
                            className="main_btn"
                            style={{ border: 'none', cursor: 'pointer' }}
                            onClick={handleAddShopCart}
                        >
                            Thêm vào giỏ
                        </button>
                    </div>
                </div>
            </div>

            {isOpen && (
                <ImageLightbox mainSrc={imgPreview} onCloseRequest={() => setIsOpen(false)} />
            )}
        </div>
    );
}

export default InfoDetailProduct;
