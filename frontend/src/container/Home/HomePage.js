import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import HomeBanner from '../../component/HomeFeature/HomeBanner';
import ProductFeature from '../../component/HomeFeature/ProductFeature';
import { getAllBanner, getProductFeatureService, getProductNewService, getNewBlog, getProductRecommendService } from '../../services/userService';
import { resolveImageUrl } from '../../utils/CommonUtils';
import { useStorefront } from '../../context/StorefrontContext';
import { collectionProducts } from '../../utils/collections';

export default function HomePage() {
    const { user, recent, catalog, loadCatalog } = useStorefront();
    const [data, setData] = useState(null);
    const [retry, setRetry] = useState(0);
    useEffect(() => {
        let live = true;
        window.scrollTo(0, 0);
        Promise.all([
            getNewBlog(3), getAllBanner({ limit: 6, offset: 0 }),
            getProductFeatureService(8), getProductNewService(8),
            user ? getProductRecommendService({ limit: 12, userId: user.id }) : null,
        ]).then(responses => {
            if (!live) return;
            const [blogs, banners, featured, latest, picks] = responses.map(res =>
                res?.errCode === 0 && Array.isArray(res.data) ? res.data : []);
            setData({ blogs, banners, featured, latest, picks, error: responses[3]?.errCode !== 0 });
        });
        return () => { live = false; };
    }, [user, retry]);
    useEffect(() => { if (recent.length) loadCatalog(); }, [loadCatalog, recent.length]);

    return <main className="es-home">
        <HomeBanner banners={data?.banners || []} />
        <nav className="es-categories es-width" aria-label="Mua theo danh mục">
            {Object.entries({ AO: 'Áo', QUAN: 'Quần', GIAY: 'Giày dép', PHUKIEN: 'Phụ kiện' }).map(([code, label]) =>
                <Link key={code} to={'/shop?category=' + code}>{label} <i className="ti-arrow-top-right" /></Link>)}
        </nav>
        {!data ? <p className="es-empty" role="status">Đang tải sản phẩm…</p> :
            data.error ? <div className="es-empty" role="alert">
                <p>Chưa thể tải bộ sưu tập.</p>
                <button type="button" className="es-primary" onClick={() => { setData(null); setRetry(retry + 1); }}>Tải lại</button>
            </div> : !data.latest.length && !data.featured.length && <p className="es-empty">Bộ sưu tập đang được cập nhật.</p>}
        <ProductFeature title="Gợi ý cho bạn" data={data?.picks} />
        <ProductFeature title="Mới về" to="/shop" data={data?.latest} />
        <ProductFeature title="Được quan tâm" to="/shop?sort=popular" data={data?.featured} />
        <ProductFeature title="Đã xem gần đây" to="/recently-viewed" data={collectionProducts(catalog || [], recent)} />
        {data?.blogs.length > 0 && <section className="es-width es-feature">
            <div className="es-section-title">
                <h2>Chuyện phong cách</h2><Link to="/blog">Đọc thêm <i className="ti-arrow-right" /></Link>
            </div>
            <div className="es-stories">
                {data.blogs.map(blog => <Link to={'/blog-detail/' + blog.id} key={blog.id}>
                    {blog.image && <img loading="lazy" src={resolveImageUrl(blog.image)} alt="" />}
                    <h3>{blog.title}</h3>
                </Link>)}
            </div>
        </section>}
    </main>;
}
