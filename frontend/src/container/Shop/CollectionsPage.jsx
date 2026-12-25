import React, { useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import ItemProduct from '../../component/Product/ItemProduct';
import { useStorefront } from '../../context/StorefrontContext';
import { collectionProducts } from '../../utils/collections';

export default function CollectionsPage() {
    const { wishlist, recent, catalog, loadCatalog, error } = useStorefront();
    const { pathname } = useLocation();
    const saved = pathname === '/wishlist';
    const items = collectionProducts(catalog || [], saved ? wishlist : recent);
    useEffect(() => {
        loadCatalog();
        window.scrollTo(0, 0);
    }, [loadCatalog, pathname]);

    return <main className="es-width es-collection">
        <h1>Tủ đồ của tôi</h1>
        <nav className="es-tabs" aria-label="Danh sách cá nhân">
            <NavLink to="/wishlist">Yêu thích</NavLink>
            <NavLink to="/recently-viewed">Đã xem gần đây</NavLink>
        </nav>
        <p>Các sản phẩm được lưu cho tài khoản của bạn trên trình duyệt này.</p>
        {error ? <button className="es-primary" type="button" onClick={loadCatalog}>Tải lại danh sách</button>
            : !catalog ? <p role="status">Đang tải…</p>
                : items.length ? <div className="es-grid">
                    {items.map(product => <ItemProduct key={product.id} product={product} />)}
                </div> : <div className="es-empty">
                    <p>{saved ? 'Bạn chưa lưu sản phẩm yêu thích nào.' : 'Bạn chưa xem sản phẩm nào gần đây.'}</p>
                    <Link to="/shop" className="es-primary">Khám phá cửa hàng</Link>
                </div>}
    </main>;
}
