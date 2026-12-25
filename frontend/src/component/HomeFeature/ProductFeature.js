import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import ItemProduct from '../Product/ItemProduct';

export default function ProductFeature({ title, data = [], to }) {
    const rail = useRef(null);
    if (!data.length) return null;
    function move(direction) {
        const node = rail.current;
        node.scrollBy({ left: direction * node.clientWidth, behavior: 'smooth' });
    }
    return <section className="es-width es-feature">
        <div className="es-section-title">
            <h2>{title}</h2>
            {to && <Link to={to}>Xem tất cả <i className="ti-arrow-right" /></Link>}
            {data.length > 2 && <div className={'es-controls' + (data.length <= 4 ? ' es-mobile' : '')}>
                <button type="button" aria-label="Sản phẩm trước" onClick={() => move(-1)}><i className="ti-angle-left" /></button>
                <button type="button" aria-label="Sản phẩm tiếp theo" onClick={() => move(1)}><i className="ti-angle-right" /></button>
            </div>}
        </div>
        <div ref={rail} className="es-rail">
            {data.map(product => <ItemProduct key={product.id} product={product} />)}
        </div>
    </section>;
}
