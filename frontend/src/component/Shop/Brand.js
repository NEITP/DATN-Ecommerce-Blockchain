import React, { useState, useEffect } from 'react';
import { getAllCodeService } from '../../services/userService';

function Brand({ handleRecevieDataBrand }) {
    const [activeLinkId, setActiveLinkId] = useState('ALL');
    const [arrBrand, setArrBrand] = useState([]);

    const handleClickBrand = (code) => {
        setActiveLinkId(code);
        handleRecevieDataBrand?.(code);
    };

    useEffect(() => {
        let isMounted = true;
        const fetchBrand = async () => {
            const arrData = await getAllCodeService('BRAND');
            if (isMounted && arrData && arrData.errCode === 0) {
                const items = [
                    { createdAt: null, code: 'ALL', type: 'BRAND', value: 'Tất cả' },
                    ...(arrData.data || []),
                ];
                setArrBrand(items);
            }
        };
        fetchBrand();
        return () => {
            isMounted = false;
        };
    }, []);

    return (
        <aside className="left_widgets p_filter_widgets">
            <div className="l_w_title">
                <h3>Các thương hiệu</h3>
            </div>
            <div className="widgets_inner">
                <ul className="list">
                    {arrBrand.map((item, index) => (
                        <li
                            className={item.code === activeLinkId ? 'active' : ''}
                            style={{ cursor: 'pointer' }}
                            onClick={() => handleClickBrand(item.code)}
                            key={item.code || index}
                        >
                            <span>{item.value}</span>
                        </li>
                    ))}
                </ul>
            </div>
        </aside>
    );
}

export default Brand;
