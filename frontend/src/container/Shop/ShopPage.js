import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import MainShop from '../../component/Shop/MainShop';
import Category from '../../component/Shop/Category';
import Brand from '../../component/Shop/Brand';

function ShopPage() {
    const [categoryId, setCategoryId] = useState('');
    const [brandId, setBrandId] = useState('');
    const myRef = useRef(null);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    const handleRecevieDataCategory = (code) => {
        setCategoryId(code);
    };

    const handleRecevieDataBrand = (code) => {
        setBrandId(code);
    };

    return (
        <div>
            <section ref={myRef} className="banner_area">
                <div className="banner_inner d-flex align-items-center">
                    <div className="container">
                        <div className="banner_content d-md-flex justify-content-between align-items-center">
                            <div className="mb-3 mb-md-0">
                                <h2>Danh mục cửa hàng</h2>
                                <p>Hãy lựa chọn sản phẩm phù hợp cho chính mình</p>
                            </div>
                            <div className="page_link">
                                <Link to="/">Trang chủ</Link>
                                <Link to="/shop">Cửa hàng</Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
            <section className="cat_product_area section_gap">
                <div className="container">
                    <div className="row flex-row-reverse">
                        <MainShop categoryId={categoryId} brandId={brandId} myRef={myRef} />
                        <div className="col-lg-3">
                            <div className="left_sidebar_area">
                                <Category handleRecevieDataCategory={handleRecevieDataCategory} />
                                <Brand handleRecevieDataBrand={handleRecevieDataBrand} />
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}

export default ShopPage;
