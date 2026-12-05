import { useEffect, useState } from 'react';
import { getProducts } from './storefrontData.js';

export function useCatalog(enabled) {
    const [state, setState] = useState({ products: [], error: '', loading: enabled });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!enabled) return;
        const controller = new AbortController();
        getProducts(controller.signal).then(products => {
            if (!controller.signal.aborted) setState({ products, error: '', loading: false });
        }).catch(error => {
            if (!controller.signal.aborted) setState({ products: [], error: error.message, loading: false });
        });
        return () => controller.abort();
    }, [attempt, enabled]);

    return { ...state, retry() {
        setState({ products: [], error: '', loading: true });
        setAttempt(previous => previous + 1);
    } };
}
