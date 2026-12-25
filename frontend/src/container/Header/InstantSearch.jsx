import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStorefront } from '../../context/StorefrontContext';
import { filterProducts, productLink } from '../../utils/catalog';
import { Price, ProductImage } from '../../component/Product/ItemProduct';

export default function InstantSearch() {
    const { catalog, loadCatalog, error } = useStorefront();
    const [text, setText] = useState('');
    const [open, setOpen] = useState(false);
    const navigate = useNavigate();
    const query = text.trim();
    const results = useMemo(() => query && catalog ? filterProducts(catalog, new URLSearchParams({ q: query })) : [], [catalog, query]);
    const target = '/shop?' + new URLSearchParams({ q: query });
    return (
        <form className="es-quick" role="search"
            onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
            onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}
            onSubmit={e => { e.preventDefault(); setOpen(false); navigate(target); }}>
            <button type="submit" aria-label="Tìm kiếm"><i className="ti-search" /></button>
            <input aria-label="Tìm nhanh sản phẩm" type="search" placeholder="Tìm sản phẩm…" autoComplete="off"
                value={text} onFocus={() => { setOpen(true); loadCatalog(); }}
                onChange={e => { setOpen(true); setText(e.target.value); }} />
            {open && query && (
                <div className="es-suggestions">
                    <div role="status">
                        {error ? 'Chưa tải được sản phẩm.' : !catalog ? 'Đang tìm…' :
                            results.length ? results.length + ' kết quả' : 'Không có sản phẩm phù hợp.'}
                    </div>
                    {results.slice(0, 5).map(product =>
                        <Link key={product.id} to={productLink(product)}>
                            <ProductImage src={product.variant.productImage?.[0]?.image} />
                            <span>{product.name}<Price variant={product.variant} /></span>
                        </Link>
                    )}
                    {results.length > 0 && <Link to={target}>Xem tất cả <i className="ti-arrow-right" /></Link>}
                </div>
            )}
        </form>
    );
}
