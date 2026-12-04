import React, { useState } from 'react';
import { resolveImageUrl } from '../../utils/CommonUtils';

function ImgDetailProduct({ images = [], onPreview }) {
    const [activeIdx, setActiveIdx] = useState(0);
    const list = Array.isArray(images) ? images : [];
    const current = list[activeIdx] || list[0];

    return (
        <div className="col-lg-6">
            <div className="s_product_img">
                <div className="carousel slide">
                    {list.length > 0 && (
                        <ol className="carousel-indicators">
                            {list.map((item, index) => (
                                <li
                                    key={item.id || index}
                                    className={index === activeIdx ? 'active' : ''}
                                    style={{ cursor: 'pointer' }}
                                    onClick={() => setActiveIdx(index)}
                                >
                                    <img
                                        height="60"
                                        className="w-100"
                                        style={{ objectFit: 'cover' }}
                                        src={resolveImageUrl(item.image || item)}
                                        alt={`Ảnh ${index + 1}`}
                                    />
                                </li>
                            ))}
                        </ol>
                    )}
                    <div className="carousel-inner">
                        {current && (
                            <div
                                className="carousel-item active"
                                style={{ cursor: onPreview ? 'pointer' : 'default' }}
                                onClick={() => onPreview?.(current.image || current)}
                            >
                                <img
                                    className="d-block w-100"
                                    style={{ objectFit: 'cover', height: '450px' }}
                                    src={resolveImageUrl(current.image || current)}
                                    alt="Hình ảnh sản phẩm"
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ImgDetailProduct;
