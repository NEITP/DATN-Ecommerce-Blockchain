import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { resolveImageUrl } from '../../utils/CommonUtils';

export default function HomeBanner({ banners }) {
    const [index, setIndex] = useState(0);
    const slides = [
        { name: 'Tủ đồ thường ngày', image: '/resources/img/offer-bg.png' },
        ...banners.filter(banner => banner.image),
        { name: 'Điểm nhấn tinh tế', image: '/resources/img/b3.jpg', category: 'PHUKIEN' },
    ];
    const current = slides[index] || slides[0];
    function step(delta) {
        setIndex(value => (value + delta + slides.length) % slides.length);
    }
    return <section className={'es-hero' + (index === 0 ? ' es-intro' : '')} aria-label="Bộ sưu tập">
        <div className="es-hero-image">
            <img src={resolveImageUrl(current.image)} alt="" fetchpriority="high" />
        </div>
        <div className="es-width">
            <div className="es-hero-copy" aria-live="polite">
                <span className="es-kicker">Bộ sưu tập Eiser</span>
                <h1>{index === 0 ? <>Tối giản cho<br /><em>mỗi ngày.</em></> : current.name}</h1>
                <Link className="es-primary" to={current.category ? '/shop?category=' + current.category : '/shop'}>
                    Khám phá ngay <i className="ti-arrow-right" />
                </Link>
            </div>
            <div className="es-controls">
                <button type="button" aria-label="Bộ sưu tập trước" onClick={() => step(-1)}><i className="ti-arrow-left" /></button>
                <span>{String(index + 1).padStart(2, '0')} <span>/ {String(slides.length).padStart(2, '0')}</span></span>
                <button type="button" aria-label="Bộ sưu tập tiếp theo" onClick={() => step(1)}><i className="ti-arrow-right" /></button>
            </div>
        </div>
    </section>;
}
