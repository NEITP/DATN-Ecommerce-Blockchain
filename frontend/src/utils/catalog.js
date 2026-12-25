const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
const sizeOf = size => size.sizeData?.value || size.sizeId;
export const priceOf = variant => Number(variant?.discountPrice ?? variant?.originalPrice ?? 0);

export function filterOptions(products) {
    const facets = { category: new Map(), brand: new Map(), size: new Map() };
    for (const product of products) {
        for (const field of ['category', 'brand']) {
            const id = product[field + 'Id'];
            if (id) facets[field].set(id, product[field + 'Data']?.value || id);
        }
        for (const variant of product.productDetail || []) {
            for (const size of variant.productDetailSize || []) {
                const label = sizeOf(size);
                if (label) facets.size.set(label, label);
            }
        }
    }
    return Object.fromEntries(Object.entries(facets).map(([key, map]) => [
        key, Array.from(map, ([value, label]) => ({ value, label })),
    ]));
}

export function filterProducts(products, params) {
    const terms = normalize(params.get('q') || '').split(/\s+/).filter(Boolean);
    const categories = params.getAll('category');
    const brands = params.getAll('brand');
    const sizes = params.getAll('size');
    const inStock = params.get('stock') === '1';
    const sale = params.get('sale') === '1';
    const min = Number(params.get('min') || 0);
    const max = Number(params.get('max') || Infinity);
    const result = [];

    for (const product of products) {
        if (categories.length && !categories.includes(product.categoryId)) continue;
        if (brands.length && !brands.includes(product.brandId)) continue;
        const base = [product.name, product.brandData?.value, product.categoryData?.value, product.material].join(' ');
        // Keep the matched variation so that card price, selected size and detail link agree.
        for (const variant of product.productDetail || []) {
            const price = priceOf(variant);
            if (price < min || price > max || (sale && !(price < variant.originalPrice))) continue;
            const text = normalize(base + ' ' + (variant.nameDetail || ''));
            if (!terms.every(term => text.includes(term))) continue;
            const size = variant.productDetailSize?.find(item =>
                (!sizes.length || sizes.includes(sizeOf(item))) && (!inStock || item.stock > 0));
            if ((sizes.length || inStock) && !size) continue;
            result.push({ ...product, variant, chosenSize: (sizes.length || inStock) ? size.id : null });
            break;
        }
    }
    switch (params.get('sort')) {
        case 'price-asc': return result.sort((a, b) => priceOf(a.variant) - priceOf(b.variant));
        case 'price-desc': return result.sort((a, b) => priceOf(b.variant) - priceOf(a.variant));
        case 'name': return result.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
        case 'popular': return result.sort((a, b) => b.view - a.view);
        default: return result;
    }
}

export function pageSlice(products, requestedPage, limit) {
    const pages = Math.max(1, Math.ceil(products.length / limit));
    const page = Math.min(pages, Math.max(1, parseInt(requestedPage, 10) || 1));
    return { items: products.slice((page - 1) * limit, page * limit), page, pages };
}

export function productLink(product) {
    const params = new URLSearchParams();
    if (product.variant?.id && product.variant.id !== product.productDetail?.[0]?.id) {
        params.set('variant', product.variant.id);
    }
    if (product.chosenSize) params.set('size', product.chosenSize);
    return '/detail-product/' + product.id + (params.size ? '?' + params : '');
}
