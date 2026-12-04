import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getDetailProductByIdService, getProductRecommendService } from '../../services/productService';
import InfoDetailProduct from '../../component/Product/InfoDetailProduct';
import ProfileProduct from '../../component/Product/ProfileProduct';
import ReviewProduct from '../../component/Product/ReviewProduct';
import DescriptionProduct from '../../component/Product/DescriptionProduct';
import ProductFeature from '../../component/HomeFeature/ProductFeature';
import { safeParseUser } from '../../utils/CommonUtils';

function DetailProductPage() {
    const [dataProduct, setDataProduct] = useState({});
    const [dataDetailSize, setDataDetailSize] = useState({});
    const [user, setUser] = useState(null);
    const [dataProductRecommend, setDataProductRecommend] = useState([]);
    const [activeTab, setActiveTab] = useState('profile');
    const { id } = useParams();

    useEffect(() => {
        let isMounted = true;
        const userData = safeParseUser();
        setUser(userData);
        window.scrollTo(0, 0);

        const loadData = async () => {
            if (id) {
                const res = await getDetailProductByIdService(id);
                if (isMounted && res && res.errCode === 0 && res.data) {
                    setDataProduct(res.data);
                }
            }
            if (userData?.id) {
                const recRes = await getProductRecommendService({
                    limit: 20,
                    userId: userData.id,
                });
                if (isMounted && recRes && recRes.errCode === 0) {
                    setDataProductRecommend(recRes.data || []);
                }
            }
        };

        loadData();
        return () => {
            isMounted = false;
        };
    }, [id]);

    return (
        <div>
            <section className="banner_area">
                <div className="banner_inner d-flex align-items-center">
                    <div className="container">
                        <div className="banner_content d-md-flex justify-content-between align-items-center">
                            <div className="mb-3 mb-md-0">
                                <h2>Chi tiết sản phẩm</h2>
                                <p>Thông số chi tiết về sản phẩm</p>
                            </div>
                            <div className="page_link">
                                <Link to="/">Trang chủ</Link>
                                <Link to="/shop">Cửa hàng</Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <div className="product_image_area">
                <div className="container">
                    <InfoDetailProduct
                        userId={user?.id || ''}
                        dataProduct={dataProduct}
                        sendDataFromInforDetail={setDataDetailSize}
                    />
                </div>
            </div>

            <section className="product_description_area">
                <div className="container">
                    <ul className="nav nav-tabs" role="tablist">
                        <li className="nav-item">
                            <button
                                type="button"
                                className={`nav-link${activeTab === 'profile' ? ' active' : ''}`}
                                onClick={() => setActiveTab('profile')}
                            >
                                Thông số chi tiết
                            </button>
                        </li>
                        <li className="nav-item">
                            <button
                                type="button"
                                className={`nav-link${activeTab === 'description' ? ' active' : ''}`}
                                onClick={() => setActiveTab('description')}
                            >
                                Mô tả chi tiết
                            </button>
                        </li>
                        <li className="nav-item">
                            <button
                                type="button"
                                className={`nav-link${activeTab === 'review' ? ' active' : ''}`}
                                onClick={() => setActiveTab('review')}
                            >
                                Đánh giá
                            </button>
                        </li>
                    </ul>

                    <div className="tab-content">
                        {activeTab === 'profile' && (
                            <div className="tab-pane fade show active">
                                <ProfileProduct data={dataDetailSize} />
                            </div>
                        )}
                        {activeTab === 'description' && (
                            <div className="tab-pane fade show active">
                                <DescriptionProduct data={dataProduct.contentHTML} />
                            </div>
                        )}
                        {activeTab === 'review' && (
                            <div className="tab-pane fade show active">
                                <ReviewProduct />
                            </div>
                        )}
                    </div>
                </div>

                {user && dataProductRecommend.length > 0 && (
                    <ProductFeature title="Sản phẩm bạn quan tâm" data={dataProductRecommend} />
                )}
            </section>
        </div>
    );
}

export default DetailProductPage;
