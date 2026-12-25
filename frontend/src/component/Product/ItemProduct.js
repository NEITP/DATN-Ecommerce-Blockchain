import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStorefront } from '../../context/StorefrontContext';
import CommonUtils, { resolveImageUrl } from '../../utils/CommonUtils';
import { priceOf, productLink } from '../../utils/catalog';

export function FavoriteButton({ product }) {
    const { user, wishlist, change } = useStorefront();
    const navigate = useNavigate();
    const saved = wishlist.includes(Number(product.id));
    const label = saved ? 'Bỏ yêu thích' : 'Thêm vào yêu thích';
    return (
        <button type="button" className="es-heart" aria-pressed={saved}
            aria-label={label + ' ' + product.name} title={user ? label : 'Đăng nhập để lưu sản phẩm'}
            onClick={() => user ? change('wishlist', product.id) : navigate('/login')}>
            <i className={(saved ? 'fa-solid' : 'fa-regular') + ' fa-heart'} aria-hidden="true" />
        </button>
    );
}

export function Price({ variant }) {
    const price = priceOf(variant);
    return <span className="es-price">
        {CommonUtils.formatter.format(price)}
        {price < variant?.originalPrice && <del>{CommonUtils.formatter.format(variant.originalPrice)}</del>}
    </span>;
}

export function ProductImage({ src, alt = '' }) {
    const url = resolveImageUrl(src);
    return url ? <img loading="lazy" src={url} alt={alt} /> : <span className="es-no-image">Chưa có ảnh</span>;
}

export default function ItemProduct({ product }) {
    const variant = product.variant || product.productDetail?.[0];
    const discount = Math.round((1 - priceOf(variant) / variant?.originalPrice) * 100);
    return (
        <article className="es-item">
            <Link to={productLink(product)}>
                <div className="es-item-photo">
                    <ProductImage src={variant?.productImage?.[0]?.image} />
                    {discount > 0 && <span className="es-sale">−{discount}%</span>}
                </div>
                <small>{product.brandData?.value || product.categoryData?.value}</small>
                <h3>{product.name}</h3>
                {variant ? <Price variant={variant} /> : 'Tạm hết hàng'}
            </Link>
            <FavoriteButton product={product} />
        </article>
    );
}
