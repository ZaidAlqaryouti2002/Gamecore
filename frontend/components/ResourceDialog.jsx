import React, { useEffect, useRef, useState } from 'react';
import { adminRequest } from '../adminRequest.js';

export default function ResourceDialog({ resource, singular, action, onClose, onSaved, prepareValues = values => values, submitDisabled = false, children }) {
    const dialog = useRef(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const { record, mode } = action;
    const deleting = mode === 'delete';
    const title = { add: 'Add ', edit: 'Edit ', delete: 'Delete ' }[mode] + singular + (deleting ? '?' : '');

    useEffect(() => { dialog.current.showModal(); }, []);

    async function submit(event) {
        event.preventDefault();
        if (saving || submitDisabled) return;
        const values = Object.fromEntries(new FormData(event.currentTarget));
        setSaving(true);
        setError('');

        try {
            const payload = deleting ? undefined : prepareValues(values);
            const path = resource + (record ? '/' + record.id : '');
            await adminRequest(path, { method: { add: 'POST', edit: 'PATCH', delete: 'DELETE' }[mode], data: payload });
            onSaved(deleting ? 'Record deleted.' : 'Record saved.');
        } catch (failure) {
            setError(failure.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <dialog ref={dialog} className={'management-dialog' + (deleting ? ' management-delete' : '')}
            aria-labelledby="resource-form-title" aria-describedby={deleting ? "resource-delete-copy" : undefined} onCancel={event => {
                event.preventDefault();
                if (!saving) onClose();
            }}>
            <header className="management-dialog-header">
                <h2 id="resource-form-title">{title}</h2>
                {!deleting && <button type="button" disabled={saving} aria-label="Close" onClick={onClose}><i className="bi bi-x-lg" aria-hidden="true" /></button>}
            </header>
            {deleting && <p id="resource-delete-copy">This action permanently removes the record.</p>}
            <form onSubmit={submit}>
                {!deleting && <div data-fields>
                    {children}
                </div>}
                {error && <p className="management-error" role="alert">{error}</p>}
                <footer>
                    <button type="button" autoFocus={deleting} disabled={saving} onClick={onClose}>Cancel</button>
                    <button type="submit" className={deleting ? 'management-danger' : 'management-primary'} disabled={saving || submitDisabled}>
                        {deleting ? 'Delete ' + singular : 'Save'}
                    </button>
                </footer>
            </form>
        </dialog>
    );
}
