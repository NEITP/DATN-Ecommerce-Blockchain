import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { getAllProductUser } from '../services/productService';
import { getAuthToken, safeParseUser } from '../utils/CommonUtils';
import { readCollection, changeCollection } from '../utils/collections';

const Storefront = createContext(null);
export const useStorefront = () => useContext(Storefront);

function readLists(id) {
    if (!id) return { wishlist: [], recent: [] };
    return {
        wishlist: readCollection(localStorage, id, 'wishlist'),
        recent: readCollection(localStorage, id, 'recent'),
    };
}

export function StorefrontProvider({ children }) {
    const [user] = useState(() => getAuthToken() ? safeParseUser() : null);
    const id = user?.id;
    const [lists, setLists] = useState(() => readLists(id));
    const [catalog, setCatalog] = useState(null);
    const [error, setError] = useState(false);
    const loading = useRef(false);
    const loadedAt = useRef(0);

    // Login and logout already reload this tab. Revalidate other tabs and bfcache restores too.
    useEffect(() => {
        function refresh() {
            const current = getAuthToken() && safeParseUser()?.id;
            if ((current || null) !== (id || null)) window.location.reload();
            else setLists(readLists(id));
        }
        window.addEventListener('pageshow', refresh);
        window.addEventListener('storage', refresh);
        return () => {
            window.removeEventListener('pageshow', refresh);
            window.removeEventListener('storage', refresh);
        };
    }, [id]);

    const change = useCallback((name, productId) => {
        if (!id || !getAuthToken() || safeParseUser()?.id !== id) return;
        try {
            const next = changeCollection(localStorage, id, name, productId);
            setLists(previous => ({ ...previous, [name]: next }));
        } catch {
            toast.error('Không thể lưu danh sách trên trình duyệt này.');
        }
    }, [id]);

    // This catalog API omits pagination when no limit is supplied. Fetch once per
    // browsing session on demand, then revalidate on entry after one minute.
    const loadCatalog = useCallback(async () => {
        if (loading.current || Date.now() - loadedAt.current < 60000) return;
        loading.current = true;
        setError(false);
        try {
            const res = await getAllProductUser();
            if (res?.errCode !== 0 || !Array.isArray(res.data)) throw new Error('catalog');
            setCatalog(res.data);
            loadedAt.current = Date.now();
        } catch {
            setError(true);
        } finally {
            loading.current = false;
        }
    }, []);

    return (
        <Storefront.Provider value={{ user, ...lists, change, catalog, error, loadCatalog }}>
            {children}
        </Storefront.Provider>
    );
}
