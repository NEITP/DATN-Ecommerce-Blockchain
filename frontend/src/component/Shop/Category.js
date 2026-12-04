import React, { useState, useEffect } from 'react';
import { getAllCodeService } from '../../services/userService';

function Category({ handleRecevieDataCategory }) {
    const [arrCategory, setArrCategory] = useState([]);
    const [activeLinkId, setActiveLinkId] = useState('ALL');

    useEffect(() => {
        let isMounted = true;
        const fetchCategory = async () => {
            const arrData = await getAllCodeService('CATEGORY');
            if (isMounted && arrData && arrData.errCode === 0) {
                const items = [
                    { createdAt: null, code: 'ALL', type: 'CATEGORY', value: 'Tất cả' },
                    ...(arrData.data || []),
                ];
                setArrCategory(items);
            }
        };
        fetchCategory();
        return () => {
            isMounted = false;
        };
    }, []);

    const handleClickCategory = (code) => {
        setActiveLinkId(code);
        handleRecevieDataCategory?.(code);
    };

    return (
        <aside className="left_widgets p_filter_widgets">
            <div className="l_w_title">
                <h3>Các danh mục</h3>
            </div>
            <div className="widgets_inner">
                <ul className="list">
                    {arrCategory.map((item, index) => (
                        <li
                            className={item.code === activeLinkId ? 'active' : ''}
                            style={{ cursor: 'pointer' }}
                            onClick={() => handleClickCategory(item.code)}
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

export default Category;
