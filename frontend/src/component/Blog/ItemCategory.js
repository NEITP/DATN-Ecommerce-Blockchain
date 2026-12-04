import React from 'react';

function ItemCategory({ data, activeLinkId, handleClickCategory }) {
    if (!data) return null;
    const isActive = data.code === activeLinkId;

    return (
        <li>
            <button
                type="button"
                style={{
                    cursor: 'pointer',
                    background: 'transparent',
                    border: 'none',
                    padding: 0,
                    width: '100%',
                    textAlign: 'left',
                    color: isActive ? '#71cd14' : 'inherit',
                }}
                onClick={() => handleClickCategory?.(data.code)}
                className={isActive ? 'd-flex activeCategory' : 'd-flex'}
            >
                <p>{data.value}</p>
                <p>({data.countPost})</p>
            </button>
        </li>
    );
}

export default ItemCategory;
