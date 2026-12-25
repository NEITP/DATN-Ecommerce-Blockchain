const key = (userId, name) => 'eiser:' + userId + ':' + name;
const validId = id => Number.isSafeInteger(id) && id > 0;

export function readCollection(storage, userId, name) {
    if (!userId) return [];
    try {
        const value = JSON.parse(storage.getItem(key(userId, name)));
        return Array.isArray(value) ? [...new Set(value.filter(validId))] : [];
    } catch {
        return [];
    }
}

export function changeCollection(storage, userId, name, productId) {
    const id = Number(productId);
    if (!userId || !validId(id)) return [];
    const previous = readCollection(storage, userId, name);
    const next = previous.filter(item => item !== id);
    if (name === 'recent' || !previous.includes(id)) next.unshift(id);
    if (name === 'recent') next.splice(20);
    storage.setItem(key(userId, name), JSON.stringify(next));
    return next;
}

export function collectionProducts(products, ids) {
    const byId = new Map(products.map(product => [Number(product.id), product]));
    return ids.map(id => byId.get(id)).filter(Boolean);
}
