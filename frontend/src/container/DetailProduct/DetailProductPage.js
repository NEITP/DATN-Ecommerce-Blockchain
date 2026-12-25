import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { getDetailProductByIdService, getProductRecommendService } from '../../services/productService';
import InfoDetailProduct from '../../component/Product/InfoDetailProduct';
import ProfileProduct from '../../component/Product/ProfileProduct';
import ReviewProduct from '../../component/Product/ReviewProduct';
import DescriptionProduct from '../../component/Product/DescriptionProduct';
import ProductFeature from '../../component/HomeFeature/ProductFeature';
import { useStorefront } from '../../context/StorefrontContext';

const tabs = { description: 'Mô tả', profile: 'Thông số', review: 'Đánh giá' };

export default function DetailProductPage() {
    const { id } = useParams();
    const [params] = useSearchParams();
    const { user, change } = useStorefront();
    const [product, setProduct] = useState(null);
    const [size, setSize] = useState(null);
    const [picks, setPicks] = useState([]);
    const [tab, setTab] = useState('description');
    const [error, setError] = useState(false);

    useEffect(() => {
        let live = true;
        setError(false);
        setTab('description');
        setProduct(null);
        window.scrollTo(0, 0);
        getDetailProductByIdService(id).then(res => {
            if (!live) return;
            if (res?.errCode !== 0 || !res.data?.id) {
                setError(true);
                return;
            }
            setProduct(res.data);
            if (user) change('recent', res.data.id);
        });
        return () => { live = false; };
    }, [id, user, change]);

    useEffect(() => {
        let live = true;
        getProductRecommendService({ limit: 12, userId: user?.id, productId: id }).then(res => {
            if (live && res?.errCode === 0) setPicks(res.data || []);
        });
        return () => { live = false; };
    }, [user?.id, id]);

    if (error) return <main className="es-empty"><p>Không thể tải sản phẩm này.</p><Link className="es-primary" to="/shop">Về cửa hàng</Link></main>;
    if (!product || String(product.id) !== id) return <main className="es-empty" role="status">Đang tải sản phẩm…</main>;
    return <main className="es-detail">
        <div className="es-width">
            <nav className="es-trail" aria-label="Vị trí">
                <Link to="/">Trang chủ</Link><i className="ti-angle-right" />
                <Link to="/shop">Cửa hàng</Link><i className="ti-angle-right" />
                <span>{product.name}</span>
            </nav>
            <InfoDetailProduct key={id + '?' + params} product={product} userId={user?.id}
                initialVariant={params.get('variant')} initialSize={params.get('size')} onSize={setSize} />
            <div className="es-tabs">
                {Object.entries(tabs).map(([key, label]) =>
                    <button type="button" key={key} aria-pressed={key === tab}
                        onClick={() => setTab(key)}>{label}</button>)}
            </div>
            <div className="es-info">
                {tab === 'profile' && <ProfileProduct data={size} />}
                {tab === 'description' && <DescriptionProduct data={product.contentHTML} />}
                {tab === 'review' && <ReviewProduct />}
            </div>
        </div>
        <ProductFeature title="Có thể bạn thích" data={picks.filter(p => p.id !== product.id)} />
    </main>;
}
