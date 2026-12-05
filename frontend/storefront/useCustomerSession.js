import { useEffect, useState } from 'react';
import { adminRequest } from '../adminRequest.js';

const authPath = '/shop-auth/';

export async function submitAccountForm(action, data) {
    const { token } = await adminRequest('login/csrf-token');
    const response = await fetch(authPath + action, {
        method: 'POST',
        redirect: 'manual',
        headers: { Accept: 'application/json', 'X-CSRF-TOKEN': token },
        body: data,
    });

    // The existing Laravel web forms redirect after successful submission.
    if (response.type === 'opaqueredirect') return;
    const payload = await response.json().catch(() => ({}));
    const error = new Error(payload.message || 'Could not complete the request. Please try again.');
    error.fields = payload.errors ?? {};
    throw error;
}

export function useCustomerSession() {
    const [status, setStatus] = useState('loading');

    useEffect(() => {
        const controller = new AbortController();
        fetch(authPath + 'login', { redirect: 'manual', cache: 'no-store', signal: controller.signal })
            .then(response => {
                if (response.type === 'opaqueredirect') setStatus('signed-in');
                else if (response.ok && response.headers.get('x-gamecore-auth-proxy') === '1') setStatus('guest');
                else setStatus('unavailable');
            })
            .catch(() => {
                if (!controller.signal.aborted) setStatus('unavailable');
            });
        return () => controller.abort();
    }, []);

    return status;
}
