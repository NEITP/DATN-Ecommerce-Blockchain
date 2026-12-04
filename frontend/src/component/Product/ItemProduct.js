import React from 'react';
import { Link } from 'react-router-dom';
import CommonUtils, { resolveImageUrl } from '../../utils/CommonUtils';
import './ItemProduct.scss';

function ItemProduct(props) {
    return (
        <div className={props.type}>
            <div style={{ cursor: 'pointer' }} className="single-product">
                <Link to={`/detail-product/${props.id}`} className="d-block text-decoration-none">
                    <div style={{ width: props.width, height: props.height }} className="product-img">
                        <img
                            className="img-fluid w-100 h-100"
                            style={{ objectFit: 'cover' }}
                            src={resolveImageUrl(props.img)}
                            alt={props.name}
                        />
                        <div className="p_icon">
                            <span>
                                <i className="ti-eye" />
                            </span>
                            <span>
                                <i className="ti-shopping-cart" />
                            </span>
                        </div>
                    </div>
                    <div style={{ width: props.width, minHeight: '99px' }} className="product-btm">
                        <div className="d-block">
                            <h4>{props.name}</h4>
                        </div>
                        <div className="mt-3">
                            <span className="mr-4">
                                {CommonUtils.formatter.format(props.discountPrice || 0)}
                            </span>
                            <del>{CommonUtils.formatter.format(props.price || 0)}</del>
                        </div>
                    </div>
                </Link>
            </div>
        </div>
    );
}

export default ItemProduct;
