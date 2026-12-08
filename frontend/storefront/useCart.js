import { useEffect, useRef, useState } from 'react';
import { storeRequest } from './storeRequest.js';

export function useCart(session) {
    const [addedProduct, setAddedProduct] = useState(null);
    const [items, setItems] = useState([]);
    const [ready, setReady] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const pending = useRef(false);

    useEffect(() => {
        if (session !== 'guest' && session !== 'signed-in') return;
        const controller = new AbortController();
        const options = { signal: controller.signal };
        const request = session === 'signed-in'
            ? storeRequest('cart/claim', { ...options, method: 'POST' })
            : storeRequest('cart', options);
        request
            .then(({ data }) => { setItems(data); setReady(true); })
            .catch(failure => { if (!controller.signal.aborted) setError(failure.message); });
        return () => controller.abort();
    }, [session]);

    const quantityFor = id => items.find(item => String(item.id) === String(id))?.quantity ?? 0;

    async function change(path, method, data, after) {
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
        loading: session === 'loading' || ((session === 'signed-in' || session === 'guest') && !ready && !error),
        addedProduct,
        dismissConfirmation: () => setAddedProduct(null),
        add: async (product, amount = 1) => {
            const added = await updateQuantity(product.id, quantityFor(product.id) + amount);
            if (added) setAddedProduct(product);
            return added;
        },
        needsAccount: session === 'guest',
        checkout: (data, onOrder) => change('checkout', 'POST', data, order => {
            setItems([]);
            onOrder(order);
        }),
        count: items.reduce((total, item) => total + item.quantity, 0),
    };
}
