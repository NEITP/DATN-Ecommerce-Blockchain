import React from 'react';
import ItemProduct from '../Product/ItemProduct';
import HeaderContent from '../Content/HeaderContent';

function NewProductFeature({ title, description, data = [] }) {
    return (
        <section className="new_product_area section_gap_top section_gap_bottom_custom">
            <div className="container">
                <HeaderContent mainContent={title} infoContent={description} />
                <div className="row">
                    <div className="col-lg-12 mt-5 mt-lg-0">
                        <div className="row">
                            {Array.isArray(data) &&
                                data.map((item, index) => {
                                    const detail = item.productDetail?.[0];
                                    const img = detail?.productImage?.[0]?.image;
                                    return (
                                        <ItemProduct
                                            key={item.id || index}
                                            id={item.id}
                                            type="col-lg-3 col-md-4 col-sm-6"
                                            name={item.name}
                                            img={img}
                                            price={detail?.originalPrice || 0}
                                            discountPrice={detail?.discountPrice || 0}
                                        />
                                    );
                                })}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

export default NewProductFeature;
