import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { toast } from 'react-toastify';
import { addItemCartStart } from '../../action/ShopCartAction';
import { Price, FavoriteButton, ProductImage } from './ItemProduct';
import ImageLightbox from '../../components/common/ImageLightbox';

function defaultSize(variant, preferred) {
    const sizes = variant?.productDetailSize || [];
    return sizes.find(s => String(s.id) === preferred) || sizes.find(s => s.stock > 0) || sizes[0];
}

export default function InfoDetailProduct({ product, userId, initialVariant, initialSize, onSize }) {
    const dispatch = useDispatch();
    const variants = product.productDetail || [];
    const [variant, setVariant] = useState(() => variants.find(v => String(v.id) === initialVariant) || variants[0]);
    const [size, setSize] = useState(() => defaultSize(variant, initialSize));
    const [index, setIndex] = useState(0);
    const [zoom, setZoom] = useState(false);
    const [quantity, setQuantity] = useState(1);
    const images = variant?.productImage || [];
    const src = images[index]?.image;
    const available = Number(size?.stock || 0);
    useEffect(() => { onSize(size); }, [size, onSize]);

    const selectVariant = e => {
        const selected = variants.find(v => String(v.id) === e.target.value);
        setVariant(selected);
        setSize(defaultSize(selected));
        setIndex(0);
        setQuantity(1);
    };

    function addToCart(e) {
        e.preventDefault();
        if (!userId) return toast.error('Đăng nhập để thêm vào giỏ hàng');
        if (!size?.id || !available) return toast.error('Sản phẩm hiện đã hết hàng');
        if (!Number.isInteger(Number(quantity)) || quantity < 1 || quantity > available) {
            return toast.error('Số lượng vượt quá tồn kho hoặc không hợp lệ.');
        }
        dispatch(addItemCartStart({ userId, productdetailsizeId: size.id, quantity: Number(quantity) }));
    }

    return <div className="es-product">
        <div className="es-gallery">
            <button type="button" disabled={!src} className="es-focus-photo" aria-label="Phóng to ảnh sản phẩm" onClick={() => setZoom(true)}>
                <ProductImage src={src} alt={product.name} />
                {src && <i className="ti-zoom-in" />}
            </button>
            {images.length > 1 && <div className="es-thumbs">
                {images.map((item, i) =>
                    <button type="button" key={item.id} aria-label={'Ảnh ' + (i + 1)} aria-pressed={i === index} onClick={() => setIndex(i)}>
                        <ProductImage src={item.image} />
                    </button>)}
            </div>}
        </div>

        <form className="es-buy" onSubmit={addToCart}>
            <span className="es-kicker">{[product.brandData?.value, product.categoryData?.value].filter(Boolean).join(' · ')}</span>
            <h1>{product.name}</h1>
            {variant && <Price variant={variant} />}
            <p>{variant?.description}</p>
            {variants.length > 0 && <label htmlFor="productTypeSelect">Phiên bản
                <select id="productTypeSelect" value={variant?.id} onChange={selectVariant}>
                    {variants.map(item => <option key={item.id} value={item.id}>{item.nameDetail}</option>)}
                </select>
            </label>}
            <fieldset>
                <legend>Kích cỡ</legend>
                {variant?.productDetailSize?.map(item =>
                    <button type="button" key={item.id} className="es-size" aria-pressed={item.id === size?.id}
                        onClick={() => { setSize(item); setQuantity(1); }}>
                        {item.sizeData?.value || item.sizeId || 'Tiêu chuẩn'}
                    </button>)}
            </fieldset>
            <div className="es-quantity">
                <label htmlFor="qty">Số lượng</label>
                <input id="qty" type="number" value={quantity} onChange={e => setQuantity(e.target.value)}
                    required min="1" max={available || 1} disabled={!available} />
                <span aria-live="polite">{available > 0 ? 'Còn ' + available + ' sản phẩm' : 'Hết hàng'}</span>
            </div>
            <div className="es-actions">
                <button className="es-primary" type="submit" disabled={!available}>
                    <i className="ti-bag" /> Thêm vào giỏ
                </button>
                <FavoriteButton product={product} />
            </div>
        </form>
        {zoom && <ImageLightbox mainSrc={src} onCloseRequest={() => setZoom(false)} />}
    </div>;
}
