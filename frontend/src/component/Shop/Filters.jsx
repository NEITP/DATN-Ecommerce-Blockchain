import React from 'react';

const groups = { category: 'Danh mục', brand: 'Thương hiệu', size: 'Kích cỡ' };

export default function Filters({ facets, params, update, clear, count, close }) {
    function toggle(field, value) {
        const selected = params.getAll(field);
        update(field, selected.includes(value) ? selected.filter(item => item !== value) : [...selected, value]);
    }

    return <>
        <div className="es-filter-title">
            <h2>Bộ lọc</h2>
            <button type="button" className="es-link" onClick={clear}>Xóa bộ lọc</button>
        </div>
        {Object.entries(groups).map(([key, label]) => facets[key].length > 0 &&
            <fieldset key={key} className={key === 'size' ? 'es-sizes' : ''}>
                <legend>{label}</legend>
                {facets[key].map(option => <label key={option.value}>
                    <input type="checkbox" checked={params.getAll(key).includes(option.value)}
                        onChange={() => toggle(key, option.value)} />
                    <span>{option.label}</span>
                </label>)}
            </fieldset>)}
        <fieldset>
            <legend>Khoảng giá (₫)</legend>
            <div className="es-price-inputs">
                {['min', 'max'].map((field, index) => {
                    const label = index ? 'Đến' : 'Từ';
                    return <input key={field} type="number" min="0" inputMode="numeric" placeholder={label}
                        aria-label={'Giá ' + label.toLowerCase()} value={params.get(field) || ''}
                        onChange={e => update(field, e.target.value, true)} />;
                })}
            </div>
            {Number(params.get('min')) > Number(params.get('max') || Infinity) &&
                <small role="alert">Giá tối đa cần lớn hơn hoặc bằng giá tối thiểu.</small>}
        </fieldset>
        <fieldset>
            <legend>Tình trạng</legend>
            {Object.entries({ stock: 'Còn hàng', sale: 'Đang giảm giá' }).map(([key, label]) =>
                <label key={key}><input type="checkbox" checked={params.get(key) === '1'}
                    onChange={e => update(key, e.target.checked ? '1' : '')} /> {label}</label>)}
        </fieldset>
        <button type="button" className="es-primary es-mobile" onClick={close}>Xem {count} sản phẩm</button>
    </>;
}
