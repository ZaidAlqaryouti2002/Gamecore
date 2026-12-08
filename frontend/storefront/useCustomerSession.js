import { useEffect, useState } from 'react';
import { storeRequest } from './storeRequest.js';

export async function submitAccountForm(action, data) {
    return storeRequest(action, { method: 'POST', data: data ? Object.fromEntries(data) : undefined });
}

export function useCustomerSession() {
    const [status, setStatus] = useState('loading');

    useEffect(() => {
        const controller = new AbortController();
        storeRequest('session', { signal: controller.signal })
            .then(({ customer }) => setStatus(customer ? 'signed-in' : 'guest'))
            .catch(() => {
                if (!controller.signal.aborted) setStatus('unavailable');
            });
        return () => controller.abort();
    }, []);

    return status;
}
