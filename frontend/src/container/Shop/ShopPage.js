import React, { useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import ItemProduct from '../../component/Product/ItemProduct';
import Filters from '../../component/Shop/Filters';
import { useStorefront } from '../../context/StorefrontContext';
import { filterProducts, filterOptions, pageSlice } from '../../utils/catalog';

export default function ShopPage() {
    const { catalog, error, loadCatalog } = useStorefront();
    const [params, setParams] = useSearchParams();
    const panel = useRef(null);
    const top = useRef(null);
    const options = useMemo(() => filterOptions(catalog || []), [catalog]);
    const filtered = useMemo(() => filterProducts(catalog || [], params), [catalog, params]);
    const limit = [6, 12, 18].includes(Number(params.get('limit'))) ? Number(params.get('limit')) : 12;
    const { page, pages, items } = pageSlice(filtered, params.get('page'), limit);
    useEffect(() => {
        loadCatalog();
        window.scrollTo(0, 0);
    }, [loadCatalog]);

    function update(key, value, replace = false) {
        const next = new URLSearchParams(params);
        next.delete('page');
        next.delete(key);
        for (const item of [value].flat()) {
            if (item !== '') next.append(key, item);
        }
        setParams(next, { replace });
        if (key === 'page') top.current.scrollIntoView({ block: 'start' });
    }

    function clear() {
        const next = new URLSearchParams();
        for (const key of ['q', 'sort', 'limit']) {
            if (params.has(key)) next.set(key, params.get(key));
        }
        setParams(next);
    }

    const facetCount = [...params.keys()].filter(k => !['q', 'page', 'sort', 'limit'].includes(k)).length;
    const filters = <Filters facets={options} params={params} update={update} clear={clear}
        count={filtered.length} close={() => panel.current.close()} />;

    return <main className="es-width es-shop">
        <div className="es-shop-title">
            <h1>Cửa hàng</h1>
            <label className="es-shop-search">
                <i className="ti-search" />
                <input type="search" aria-label="Tìm sản phẩm" placeholder="Tìm tên, thương hiệu, chất liệu…"
                    value={params.get('q') || ''} onChange={e => update('q', e.target.value, true)} />
            </label>
        </div>
        <div className="es-shop-layout" ref={top}>
            <aside className="es-filters es-desktop">{filters}</aside>
            <dialog ref={panel} className="es-filters es-panel" aria-label="Bộ lọc">
                <button type="button" aria-label="Đóng bộ lọc" onClick={() => panel.current.close()}><i className="ti-close" /></button>
                {filters}
            </dialog>
            <div>
                <div className="es-sort">
                    <button type="button" className="es-mobile" onClick={() => panel.current.showModal()}>
                        <i className="ti-filter" aria-hidden="true" /> Lọc{facetCount > 0 && ' (' + facetCount + ')'}
                    </button>
                    <span role="status">{catalog && filtered.length + ' sản phẩm'}</span>
                    <select aria-label="Sắp xếp" value={params.get('sort') || ''} onChange={e => update('sort', e.target.value)}>
                        <option value="">Mới nhất</option>
                        <option value="popular">Xem nhiều</option>
                        <option value="price-asc">Giá tăng dần</option>
                        <option value="price-desc">Giá giảm dần</option>
                        <option value="name">Tên A – Z</option>
                    </select>
                    <select className="es-desktop" aria-label="Số sản phẩm mỗi trang" value={limit} onChange={e => update('limit', e.target.value)}>
                        {[6, 12, 18].map(n => <option key={n} value={n}>{n} / trang</option>)}
                    </select>
                </div>
                {error ? <div className="es-empty" role="alert">
                    <p>Không thể tải sản phẩm.</p><button type="button" className="es-primary" onClick={loadCatalog}>Thử lại</button>
                </div> : !catalog ? <p className="es-empty" role="status">Đang tải sản phẩm…</p> :
                    !items.length ? <div className="es-empty">
                        <p>Không tìm thấy sản phẩm phù hợp.</p>
                        <button type="button" className="es-primary" onClick={() => setParams({})}>Xem tất cả sản phẩm</button>
                    </div> : <div className="es-grid">
                        {items.map(product => <ItemProduct key={product.id} product={product} />)}
                    </div>}
                {pages > 1 && <nav className="es-controls" aria-label="Phân trang">
                    <button aria-label="Trang trước" type="button" disabled={page === 1} onClick={() => update('page', page - 1)}><i className="ti-arrow-left" /></button>
                    <span>Trang {page} / {pages}</span>
                    <button aria-label="Trang tiếp" type="button" disabled={page === pages} onClick={() => update('page', page + 1)}><i className="ti-arrow-right" /></button>
                </nav>}
            </div>
        </div>
    </main>;
}
