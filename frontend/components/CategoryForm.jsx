import React, { useEffect, useRef, useState } from 'react';

export default function CategoryForm({ action, onClose, onSaved }) {
    const dialog = useRef(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const { category, mode } = action;
    const deleting = mode === 'delete';
    const title = { add: 'Add category', edit: 'Edit category', delete: 'Delete category?' }[mode];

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
            const endpoint = '/api/admin/categories' + (category ? '/' + category.id : '');
            const response = await fetch(endpoint, {
                method: { add: 'POST', edit: 'PATCH', delete: 'DELETE' }[mode],
                headers: { ...headers, 'Content-Type': 'application/json', 'X-CSRF-TOKEN': token },
                body: deleting ? undefined : JSON.stringify(values),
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
            aria-labelledby="category-form-title" onCancel={event => {
                event.preventDefault();
                if (!saving) onClose();
            }}>
            <header className="management-dialog-header">
                <h2 id="category-form-title">{title}</h2>
                {!deleting && <button type="button" disabled={saving} aria-label="Close" onClick={onClose}><i className="bi bi-x-lg" /></button>}
            </header>
            {deleting && <p>This action permanently removes the record.</p>}
            <form onSubmit={submit}>
                {!deleting && <div data-fields>
                    <label>Name<input name="name" required maxLength={255} defaultValue={category?.name} /></label>
                    <label>URL slug<input name="slug" maxLength={255} defaultValue={category?.slug}
                        placeholder={category ? 'Leave blank to keep the current slug' : 'Leave blank to generate from the name'} /></label>
                    <label>Description<textarea name="description" maxLength={5000} defaultValue={category?.description ?? ''} /></label>
                    <label>Status<select name="is_active" defaultValue={category?.is_active === false ? '0' : '1'}>
                        <option value="1">Active</option><option value="0">Hidden</option>
                    </select></label>
                </div>}
                {error && <p className="management-error" role="alert">{error}</p>}
                <footer>
                    <button type="button" autoFocus={deleting} disabled={saving} onClick={onClose}>Cancel</button>
                    <button type="submit" className={deleting ? 'management-danger' : 'management-primary'} disabled={saving}>
                        {deleting ? 'Delete category' : 'Save'}
                    </button>
                </footer>
            </form>
        </dialog>
    );
}
