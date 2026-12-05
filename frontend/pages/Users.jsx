import React, { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import ResourceDialog from '../components/ResourceDialog.jsx';
import tables from '../admin-tables.json';

const endpoint = '/api/admin/users';
const [title, description, , , fieldsColumns] = tables.users;
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' });

async function read(url, signal) {
    const response = await fetch(url, { headers: { Accept: 'application/json' }, signal });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(response.status === 401 ? 'Sign in as admin and reload this page.' : payload.message || 'Could not load users.');
    return payload;
}

function UserFields({ user }) {
    const editing = Boolean(user);

    return <>
        <label>Name<input name="name" autoComplete="name" defaultValue={user?.name} maxLength={255} required /></label>
        <label>Email<input name="email" type="email" autoComplete="email" defaultValue={user?.email} maxLength={255} required /></label>
        <label>Phone<input name="phone" type="tel" autoComplete="tel" defaultValue={user?.phone ?? ''} maxLength={30} /></label>
        <label>Password<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72}
            required={!editing} placeholder={editing ? 'Leave blank to keep the current password' : undefined} /></label>
        <label>Active<select name="is_active" defaultValue={editing && !Number(user.is_active) ? '0' : '1'}>
            <option value="1">Yes</option><option value="0">No</option>
        </select></label>
    </>;
}

function UserDetails({ id }) {
    const [user, setUser] = useState(null);
    const [error, setError] = useState('');
    useEffect(() => {
        const controller = new AbortController();
        read(endpoint + '/' + encodeURIComponent(id), controller.signal)
            .then(result => setUser(result.data))
            .catch(failure => { if (failure.name !== 'AbortError') setError(failure.message); });
        return () => controller.abort();
    }, [id]);
    const facts = user && [
        ['Email', user.email],
        ['Phone', user.phone],
        ['Status', Number(user.is_active) ? 'Active' : 'Inactive'],
        ['Last updated', user.updated_at ? dateFormat.format(new Date(user.updated_at)) : null],
    ];
    return <AdminLayout title={user?.name ?? 'User details'} activePage="Users" description="Customer contact and account access.">
        <section className="management-card" aria-labelledby="record-facts">
            <header className="management-dialog-header">
                <h2 id="record-facts">Details</h2>
                <a className="management-back" href="/users"><i className="bi bi-arrow-left" aria-hidden="true" /> Back to Users</a>
            </header>
            {error ? <p role="alert">{error}</p> : !facts ? <p role="status">Loading user...</p> : (
                <dl className="management-facts">{facts.map(([label, value]) => <div key={label}>
                    <dt>{label}</dt><dd>{(value || null) ?? '—'}</dd>
                </div>)}</dl>
            )}
        </section>
    </AdminLayout>;
}

export default function Users({ detailId }) {
    return detailId ? <UserDetails id={detailId} /> : <UserList />;
}

function UserList() {
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [revision, setRevision] = useState(0);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [action, setAction] = useState(null);

    useEffect(() => {
        const controller = new AbortController();
        const params = new URLSearchParams({ page });
        if (search.trim()) params.set('search', search.trim());
        setError('');
        read(endpoint + '?' + params, controller.signal).then(payload => {
            if (page > payload.last_page) setPage(payload.last_page);
            else setResult(payload);
        }).catch(failure => { if (failure.name !== 'AbortError') setError(failure.message); });
        return () => controller.abort();
    }, [page, search, revision]);

    const columns = fieldsColumns.map(([key, label]) => ({
        key, label,
        render: user => {
            if (key === 'updated_at') return user.updated_at ? dateFormat.format(new Date(user.updated_at)) : '—';
            if (key === 'is_active') {
                const active = Boolean(Number(user.is_active));
                return <span className="management-status" data-state={active ? 'active' : 'inactive'}>{active ? 'Active' : 'Inactive'}</span>;
            }
            return user[key] ?? '—';
        },
    }));
    columns.push({ key: 'actions', label: 'Actions', render: user => (
        <div className="management-row-actions">
            <button type="button" aria-label="View user" title="View user" onClick={() => window.location.assign('/users/' + user.id)}><i className="bi bi-eye" aria-hidden="true" /></button>
            <button type="button" aria-label="Edit user" title="Edit user" onClick={() => setAction({ mode: 'edit', record: user })}><i className="bi bi-pencil" aria-hidden="true" /></button>
            <button type="button" aria-label="Delete user" title="Delete user" onClick={() => setAction({ mode: 'delete', record: user })}><i className="bi bi-trash3" aria-hidden="true" /></button>
        </div>
    ) });

    return <AdminLayout title={title} description={description}>
        <section className="management-card">
            <div className="management-toolbar">
                <label className="management-search"><i className="bi bi-search" aria-hidden="true" />
                    <input type="search" maxLength={100} aria-label="Search users" placeholder="Search users…" value={search}
                        onChange={event => { setSearch(event.target.value); setPage(1); setMessage(''); }} />
                </label>
                <button type="button" className="management-primary" data-add onClick={() => setAction({ mode: 'add' })}>
                    <i className="bi bi-plus-lg" aria-hidden="true" /> Add user
                </button>
            </div>
            {(error) && <p role="alert">{error} <a href="http://127.0.0.1:8000/admin/login" target="_blank" rel="noopener">Admin sign-in</a></p>}
            {!error && <p role="status" data-status>{message || (!result ? 'Loading users...' : !result.data.length ? 'No users found.' : '')}</p>}
            <DataTable label="Users" columns={columns} rows={error ? [] : result?.data ?? []} />
            {!error && result?.last_page > 1 && <nav className="management-pagination" aria-label="Table pages">
                <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                <span>Page {page} of {result.last_page}</span>
                <button type="button" disabled={page >= result.last_page} onClick={() => setPage(page + 1)}>Next</button>
            </nav>}
            {action && <ResourceDialog resource="users" singular="user" action={action} onClose={() => setAction(null)} onSaved={notice => {
                if (action.mode === 'add') { setSearch(''); setPage(1); }
                setAction(null);
                setMessage(notice);
                setRevision(current => current + 1);
            }}>
                <UserFields user={action.record} />
            </ResourceDialog>}
        </section>
    </AdminLayout>;
}
