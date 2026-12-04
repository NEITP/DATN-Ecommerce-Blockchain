import React from 'react';
import Slider from 'react-slick';
import 'slick-carousel/slick/slick.css';
import 'slick-carousel/slick/slick-theme.css';
import ItemProduct from '../Product/ItemProduct';
import HeaderContent from '../Content/HeaderContent';
import './ProductFeature.scss';

function ProductFeature({ title, data = [] }) {
    const items = Array.isArray(data) ? data : [];
    const settings = {
        dots: false,
        infinite: items.length > 4,
        speed: 500,
        slidesToShow: Math.min(4, Math.max(1, items.length)),
        slidesToScroll: 1,
        responsive: [
            { breakpoint: 992, settings: { slidesToShow: Math.min(2, Math.max(1, items.length)) } },
            { breakpoint: 576, settings: { slidesToShow: 1 } },
        ],
    };

    if (items.length === 0) return null;

    return (
        <section className="feature_product_area section_gap_bottom_custom">
            <div className="container">
                <HeaderContent mainContent={title} infoContent="Bạn sẽ không thất vọng khi lựa chọn" />
                <div className="row box-productFeature">
                    <Slider {...settings}>
                        {items.map((item, index) => {
                            const detail = item.productDetail?.[0];
                            const img = detail?.productImage?.[0]?.image;
                            return (
                                <ItemProduct
                                    id={item.id}
                                    key={item.id || index}
                                    width="100%"
                                    height="320px"
                                    type="px-2"
                                    name={item.name}
                                    img={img}
                                    price={detail?.originalPrice || 0}
                                    discountPrice={detail?.discountPrice || 0}
                                />
                            );
                        })}
                    </Slider>
                </div>
            </div>
        </section>
    );
}

export default ProductFeature;
