import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterProducts, filterOptions, pageSlice } from '../src/utils/catalog.js';
import { readCollection, changeCollection, collectionProducts } from '../src/utils/collections.js';

const products = [
    {
        id: 3, name: 'Áo len Đà Lạt', categoryId: 'AO', categoryData: { value: 'Áo' },
        material: 'Sợi bông', brandId: 'A', brandData: { value: 'Eiser' },
        productDetail: [
            { id: 11, nameDetail: 'Vàng', discountPrice: 300000, originalPrice: 450000,
                productDetailSize: [{ sizeData: { value: 'M' }, stock: 0 }, { sizeData: { value: 'L' }, stock: 1 }] },
            { id: 12, nameDetail: 'Xanh', discountPrice: 550000, originalPrice: 550000,
                productDetailSize: [{ sizeData: { value: 'M' }, stock: 3 }] },
        ],
    },
    { id: 2, name: 'Quần kaki', categoryId: 'QUAN', brandId: 'A',
        productDetail: [{ id: 13, originalPrice: 200000, discountPrice: 200000 }] },
    { id: 1, name: 'Áo ấm', categoryId: 'AO', brandId: 'B',
        productDetail: [{ id: 14, originalPrice: 350000, discountPrice: 0 }] },
];

const matches = query => filterProducts(products, new URLSearchParams(query));
const ids = query => matches(query).map(p => p.id);

test('Vietnamese search accepts unaccented terms, material, brand and variant', () => {
    assert.deepEqual(ids('q=DA+lat+ao+eiser+bong'), [3]);
    assert.equal(matches('q=áo+xanh')[0]?.variant?.id, 12);
    assert.deepEqual(ids('q=khongco'), []);
});

test('filters use OR within facets and AND across facets, respect zero prices and inclusive boundaries', () => {
    assert.deepEqual(ids('category=AO&category=QUAN&brand=A'), [3, 2]);
    assert.deepEqual(ids('category=AO&min=300000&max=300000&sale=1'), [3]);
    assert.deepEqual(ids('max=0'), [1]);
    assert.deepEqual(ids('brand=B&min=100'), []);
});

test('price, stock and size must match the same variant and the same size', () => {
    assert.deepEqual(ids('size=M&stock=1&max=300000'), []);
    assert.deepEqual(ids('size=M&stock=1&sale=1'), []);
    assert.equal(matches('size=M&stock=1')[0]?.variant?.id, 12);
    assert.deepEqual(ids('size=L&stock=1&sale=1'), [3]);
    assert.deepEqual(filterOptions(products).size.map(o => o.value).sort(), ['L', 'M']);
});

test('sorting applies to the entire filtered catalog before paging, keeping source order intact', () => {
    assert.deepEqual(ids('sort=price-asc'), [1, 2, 3]);
    assert.deepEqual(ids('sort=price-desc'), [3, 2, 1]);
    assert.deepEqual(ids(''), [3, 2, 1]);
    assert.deepEqual(pageSlice(products, 99, 2).items.map(p => p.id), [1]);
    assert.equal(pageSlice([], -1, 2).page, 1);
});

function storage() {
    const map = new Map();
    return { getItem: key => map.get(key), setItem: (key, value) => map.set(key, value) };
}

test('wishlist survives switching accounts, toggles by product ID and ignores unauthenticated writes', () => {
    const store = storage();
    changeCollection(store, 17, 'wishlist', 3);
    changeCollection(store, 29, 'wishlist', 1);
    changeCollection(store, null, 'wishlist', 3);
    assert.deepEqual(readCollection(store, 17, 'wishlist'), [3]);
    assert.deepEqual(readCollection(store, 17, 'recent'), []);
    assert.deepEqual(readCollection(store, null, 'wishlist'), []);
    changeCollection(store, 17, 'wishlist', '3');
    assert.deepEqual(readCollection(store, 17, 'wishlist'), []);
    assert.deepEqual(readCollection(store, 29, 'wishlist'), [1]);
});

test('recent history deduplicates, reorders, caps at 20 and hides inactive IDs', () => {
    const store = storage();
    for (let i = 1; i <= 22; ++i) changeCollection(store, 17, 'recent', i);
    changeCollection(store, 17, 'recent', 3);
    const recent = readCollection(store, 17, 'recent');
    assert.equal(recent.length, 20);
    assert.deepEqual(recent.slice(0, 3), [3, 22, 21]);
    assert.equal(new Set(recent).size, 20);
    assert.deepEqual(collectionProducts(products, [2, 89, 3]).map(p => p.id), [2, 3]);
    assert.deepEqual(readCollection(store, 29, 'recent'), []);
});

test('corrupt browser state cannot crash a page or become a trusted product list', () => {
    assert.deepEqual(readCollection({ getItem: () => '{' }, 2, 'recent'), []);
    assert.deepEqual(readCollection({ getItem: () => '[1,1,"x",-1,null,7]' }, 2, 'recent'), [1, 7]);
});
