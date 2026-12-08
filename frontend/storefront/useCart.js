import { useEffect, useRef, useState } from 'react';
import { storeRequest } from './storeRequest.js';
import { shop } from './storefrontData.js';

export function useCart(session) {
    const [items, setItems] = useState([]);
    const [ready, setReady] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const pending = useRef(false);

    useEffect(() => {
        if (session !== 'signed-in') return;
        const controller = new AbortController();
        storeRequest('cart', { signal: controller.signal })
            .then(({ data }) => { setItems(data); setReady(true); })
            .catch(failure => { if (!controller.signal.aborted) setError(failure.message); });
        return () => controller.abort();
    }, [session]);

    const quantityFor = id => items.find(item => String(item.id) === String(id))?.quantity ?? 0;

    async function change(path, method, data, after) {
        if (session === 'guest') {
            window.location.assign(shop('login'));
            return false;
        }
        if (!ready || pending.current) return false;
        pending.current = true;
        setBusy(true);
        setError('');
        try {
            const response = await storeRequest(path, { method, data });
            after(response.data);
            return true;
        } catch (failure) {
            setError(failure.message);
            return false;
        } finally {
            pending.current = false;
            setBusy(false);
        }
    }

    function updateQuantity(id, quantity) {
        return change('cart/' + encodeURIComponent(id), 'PUT', { quantity }, setItems);
    }

    return {
        items, quantityFor, updateQuantity, busy, error,
        loading: session === 'loading' || (session === 'signed-in' && !ready && !error),
        add: (product, amount = 1) => updateQuantity(product.id, quantityFor(product.id) + amount),
        checkout: (data, onOrder) => change('checkout', 'POST', data, order => {
            setItems([]);
            onOrder(order);
        }),
        count: items.reduce((total, item) => total + item.quantity, 0),
    };
}
