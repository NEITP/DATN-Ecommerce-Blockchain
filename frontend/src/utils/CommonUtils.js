import { PREFIX_CURRENCY, DEFAULT_AVATAR } from './constant.js';

const BACKEND_URL = (import.meta.env?.VITE_BACKEND_URL || '').replace(/\/+$/, '');

export function getAuthToken() {
    try {
        const raw = localStorage.getItem('token');
        if (!raw) return null;
        const cleaned = raw.replace(/^"+|"+$/g, '').trim();
        return cleaned || null;
    } catch {
        return null;
    }
}

export function safeParseUser() {
    try {
        const raw = localStorage.getItem('userData');
        if (!raw || raw === 'undefined' || raw === 'null') return null;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.id) {
            return parsed;
        }
        return null;
    } catch {
        return null;
    }
}

export function clearAuthStorage() {
    try {
        localStorage.removeItem('userData');
        localStorage.removeItem('token');
    } catch {
        // ignore storage errors
    }
}

export function resolveImageUrl(url, fallback = '') {
    if (!url || typeof url !== 'string') return fallback;
    const trimmed = url.trim();
    if (!trimmed) return fallback;
    if (
        trimmed.startsWith('data:image/') ||
        trimmed.startsWith('blob:') ||
        trimmed.startsWith('http://') ||
        trimmed.startsWith('https://') ||
        trimmed.startsWith('/resources/')
    ) {
        return trimmed;
    }
    if (trimmed.startsWith('/uploads/')) {
        return BACKEND_URL ? `${BACKEND_URL}${trimmed}` : trimmed;
    }
    if (trimmed.startsWith('uploads/')) {
        return BACKEND_URL ? `${BACKEND_URL}/${trimmed}` : `/${trimmed}`;
    }
    return trimmed;
}

export function resolveAvatarUrl(url) {
    return resolveImageUrl(url, DEFAULT_AVATAR);
}

// Voucher dates can be Unix seconds, milliseconds, or ISO strings.
function voucherTimestamp(value) {
    const str = String(value ?? '').trim();
    if (/^\d+$/.test(str)) return Number(str) * (str.length <= 10 ? 1000 : 1);
    return Date.parse(str);
}

export function isVoucherEligible(voucher, subtotal, now = Date.now()) {
    const type = voucher?.typeVoucherOfVoucherData;
    if (!type || !(Number(voucher.amount) > (Number(voucher.usedAmount) || 0))) return false;
    if (subtotal < (Number(type.minValue) || 0)) return false;
    const from = voucherTimestamp(voucher.fromDate);
    const to = voucherTimestamp(voucher.toDate);
    return !(now < from || now > to);
}

export function calculateDiscountedPrice(subtotal, voucherObj) {
    const safeSubtotal = Math.max(0, Math.round(Number(subtotal) || 0));
    const typeInfo = voucherObj?.typeVoucherOfVoucherData || voucherObj?.voucherData?.typeVoucherOfVoucherData;
    if (!typeInfo || safeSubtotal < (Number(typeInfo.minValue) || 0)) return safeSubtotal;
    const value = Math.max(0, Number(typeInfo.value) || 0);
    const maxValue = Math.max(0, Number(typeInfo.maxValue) || 0);
    const kind = String(typeInfo.typeVoucher || '').toLowerCase();
    const rawDiscount = kind === 'percent' ? Math.round((safeSubtotal * Math.min(value, 100)) / 100) : (value > 0 ? value : maxValue);
    const cappedDiscount = maxValue > 0 ? Math.min(rawDiscount, maxValue) : rawDiscount;
    const discount = Math.min(Math.max(0, Math.round(cappedDiscount)), safeSubtotal);
    return safeSubtotal - discount;
}

function escapeCsvCell(value) {
    if (value === null || value === undefined) return '';
    let str = typeof value === 'object' ? JSON.stringify(value) : String(value);
    // Guard against CSV formula injection
    if (/^[=+\-@\t\r]/.test(str)) {
        str = `'${str}`;
    }
    if (/[",\n\r]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

function flattenRow(row) {
    if (!row || typeof row !== 'object') return { value: row };
    const flat = {};
    for (const [k, v] of Object.entries(row)) {
        if (v !== null && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date)) {
            for (const [subK, subV] of Object.entries(v)) {
                if (subV === null || typeof subV !== 'object') {
                    flat[`${k}_${subK}`] = subV;
                }
            }
        } else if (Array.isArray(v)) {
            flat[k] = v.length;
        } else {
            flat[k] = v;
        }
    }
    return flat;
}

class CommonUtils {
    static getBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result);
            reader.onerror = (error) => reject(error);
        });
    }

    /**
     * Clean, zero-CVE UTF-8 BOM CSV export replacing legacy `xlsx`.
     * Opens directly in Microsoft Excel with full Vietnamese diacritics support.
     */
    static exportExcel(data, _nameSheet = 'Sheet1', nameFile = 'export') {
        return new Promise((resolve) => {
            const rows = Array.isArray(data) ? data : [];
            if (rows.length === 0) {
                resolve('empty');
                return;
            }
            const flatRows = rows.map(flattenRow);
            const headers = Array.from(
                flatRows.reduce((set, row) => {
                    Object.keys(row).forEach((k) => set.add(k));
                    return set;
                }, new Set())
            );

            const csvLines = [
                headers.map(escapeCsvCell).join(','),
                ...flatRows.map((row) => headers.map((h) => escapeCsvCell(row[h])).join(',')),
            ];

            const bom = '\uFEFF';
            const blob = new Blob([bom + csvLines.join('\r\n')], {
                type: 'text/csv;charset=utf-8;',
            });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `${nameFile}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            resolve('ok');
        });
    }

    static resolveImageUrl = resolveImageUrl;
    static resolveAvatarUrl = resolveAvatarUrl;
    static safeParseUser = safeParseUser;
    static getAuthToken = getAuthToken;
    static clearAuthStorage = clearAuthStorage;
    static calculateDiscountedPrice = calculateDiscountedPrice;

    static formatter = new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
        minimumFractionDigits: PREFIX_CURRENCY.minimumFractionDigits,
    });
}

export default CommonUtils;

// Cart totals are estimates; the backend revalidates prices and quantities.
export function getEstimatedUnitPrice(detail) {
    return Math.round(Number(detail?.discountPrice || detail?.originalPrice || 0) || 0);
}

export function calculateCartSubtotal(items = []) {
    if (!Array.isArray(items)) return 0;
    return items.reduce((total, item) =>
        total + getEstimatedUnitPrice(item?.productDetail) * (Number(item?.quantity) || 0), 0);
}

export function calculateCheckoutEstimate(items = [], shippingFee = 0, voucher = null) {
    const subtotal = calculateCartSubtotal(items);
    const discountedSubtotal = calculateDiscountedPrice(subtotal, voucher);
    const estimatedShipping = Math.max(0, Math.round(Number(shippingFee) || 0));
    return {
        subtotal,
        discountAmount: Math.max(0, subtotal - discountedSubtotal),
        shippingFee: estimatedShipping,
        totalPrice: Math.max(0, discountedSubtotal + estimatedShipping),
    };
}

// Completed orders keep the prices recorded at purchase, including zero.
export function getOrderUnitPrice(line) {
    return Number(line.realPrice ?? getEstimatedUnitPrice(line.productDetail));
}

export function getOrderTotal(order) {
    if (order.totalPrice != null) return Number(order.totalPrice);
    const subtotal = (order.orderDetail || []).reduce((sum, line) =>
        sum + getOrderUnitPrice(line) * (Number(line.quantity) || 0), 0);
    const shipping = Number(order.shippingFee ?? order.typeShipData?.price ?? 0);
    const discounted = order.discountAmount != null
        ? Math.max(0, subtotal - Number(order.discountAmount))
        : calculateDiscountedPrice(subtotal, order.voucherData);
    return discounted + shipping;
}
