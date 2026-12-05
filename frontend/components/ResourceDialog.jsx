import React, { useEffect, useRef, useState } from 'react';

export default function ResourceDialog({ resource, singular, action, onClose, onSaved, prepareValues = values => values, children }) {
    const dialog = useRef(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const { record, mode } = action;
    const deleting = mode === 'delete';
    const title = { add: 'Add ', edit: 'Edit ', delete: 'Delete ' }[mode] + singular + (deleting ? '?' : '');

    useEffect(() => { dialog.current.showModal(); }, []);

    async function submit(event) {
        event.preventDefault();
        if (saving) return;
        const values = Object.fromEntries(new FormData(event.currentTarget));
        setSaving(true);
        setError('');

        try {
            const headers = { Accept: 'application/json' };
            const session = await fetch('/api/admin/csrf-token', { headers });
            if (!session.ok) throw new Error('Sign in as admin again and retry.');
            const { token } = await session.json();
            const endpoint = '/api/admin/' + resource + (record ? '/' + record.id : '');
            const response = await fetch(endpoint, {
                method: { add: 'POST', edit: 'PATCH', delete: 'DELETE' }[mode],
                headers: { ...headers, 'Content-Type': 'application/json', 'X-CSRF-TOKEN': token },
                body: deleting ? undefined : JSON.stringify(prepareValues(values)),
            });

            if (!response.ok) {
                const result = await response.json().catch(() => ({}));
                throw new Error(result.message || 'Could not complete this action.');
            }
            onSaved(deleting ? 'Record deleted.' : 'Record saved.');
        } catch (failure) {
            setError(failure.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <dialog ref={dialog} className={'management-dialog' + (deleting ? ' management-delete' : '')}
            aria-labelledby="resource-form-title" onCancel={event => {
                event.preventDefault();
                if (!saving) onClose();
            }}>
            <header className="management-dialog-header">
                <h2 id="resource-form-title">{title}</h2>
                {!deleting && <button type="button" disabled={saving} aria-label="Close" onClick={onClose}><i className="bi bi-x-lg" /></button>}
            </header>
            {deleting && <p>This action permanently removes the record.</p>}
            <form onSubmit={submit}>
                {!deleting && <div data-fields>
                    {children}
                </div>}
                {error && <p className="management-error" role="alert">{error}</p>}
                <footer>
                    <button type="button" autoFocus={deleting} disabled={saving} onClick={onClose}>Cancel</button>
                    <button type="submit" className={deleting ? 'management-danger' : 'management-primary'} disabled={saving}>
                        {deleting ? 'Delete ' + singular : 'Save'}
                    </button>
                </footer>
            </form>
        </dialog>
    );
}
