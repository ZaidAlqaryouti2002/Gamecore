export async function storeRequest(path, { method = 'GET', data, signal } = {}) {
    const multipart = data instanceof FormData;
    const headers = { Accept: 'application/json' };
    if (method !== 'GET') {
        const { token } = await storeRequest('session');
        headers['X-CSRF-TOKEN'] = token;
        if (!multipart) headers['Content-Type'] = 'application/json';
    }
    const response = await fetch('/api/store/' + path, {
        method, headers, signal, cache: 'no-store', body: multipart ? data : data ? JSON.stringify(data) : undefined,
    });
    const payload = await response.json();
    if (!response.ok) {
        const error = new Error(payload.message || 'Could not complete the request.');
        error.status = response.status;
        error.fields = payload.errors ?? {};
        throw error;
    }
    return payload;
}
