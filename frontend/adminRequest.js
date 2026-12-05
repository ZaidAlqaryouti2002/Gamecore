export async function adminRequest(path, { method = 'GET', data, signal, guest = false } = {}) {
    const headers = { Accept: 'application/json' };
    if (method !== 'GET') {
        const { token } = await adminRequest(guest ? 'login/csrf-token' : 'csrf-token');
        headers['X-CSRF-TOKEN'] = token;
    }
    if (data) headers['Content-Type'] = 'application/json';
    const response = await fetch('/api/admin/' + path, {
        method, headers, signal, body: data ? JSON.stringify(data) : undefined,
    });
    if (response.status === 204) return;
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
        const error = new Error(payload.message || 'Could not complete the request.');
        error.status = response.status;
        error.fields = payload.errors ?? {};
        throw error;
    }
    return payload;
}
