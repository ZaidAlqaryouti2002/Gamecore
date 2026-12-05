import { useEffect, useState } from 'react';

const key = 'gamecore_cart';

function readCart() {
    try {
        const items = JSON.parse(localStorage.getItem(key));
        return Array.isArray(items) ? items.filter(item =>
            item && ['string', 'number'].includes(typeof item.id) &&
            Number.isSafeInteger(item.quantity) && item.quantity > 0
        ) : [];
    } catch {
        return [];
    }
}

export function useCart() {
    const [items, setItems] = useState(readCart);

    useEffect(() => {
        const sync = event => {
            if (event.key === key || event.key === null) setItems(readCart());
        };
        window.addEventListener('storage', sync);
        return () => window.removeEventListener('storage', sync);
    }, []);

    const quantityFor = id => items.find(item => String(item.id) === String(id))?.quantity ?? 0;

    function updateQuantity(id, quantity, stock) {
        const nextQuantity = Math.min(Math.max(0, quantity), Math.max(0, Number(stock) || 0));
        const index = items.findIndex(item => String(item.id) === String(id));
        const next = [...items];
        if (index >= 0 && nextQuantity === 0) next.splice(index, 1);
        else if (index >= 0) next[index] = { id, quantity: nextQuantity };
        else if (nextQuantity > 0) next.push({ id, quantity: nextQuantity });
        setItems(next);
        try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* keep the current cart usable */ }
    }

    return {
        items, quantityFor, updateQuantity,
        add: (product, amount = 1) => updateQuantity(product.id, quantityFor(product.id) + amount, product.stock),
        count: items.reduce((total, item) => total + item.quantity, 0),
    };
}
