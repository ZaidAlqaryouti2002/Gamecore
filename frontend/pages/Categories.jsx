import React, { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import CategoryForm from '../components/CategoryForm.jsx';
import DataTable from '../components/DataTable.jsx';

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' });
const columns = [
    { key: 'name', label: 'Category' },
    { key: 'description', label: 'Description' },
    { key: 'products_count', label: 'Products' },
    {
        key: 'is_active',
        label: 'Status',
        render: category => (
            <span className="management-status" data-state={category.is_active ? 'active' : 'hidden'}>
                {category.is_active ? 'Active' : 'Hidden'}
            </span>
        ),
    },
    {
        key: 'updated_at',
        label: 'Last Updated',
        render: category => category.updated_at ? dateFormat.format(new Date(category.updated_at)) : '—',
    },
];

export default function Categories() {
    const [action, setAction] = useState(null);
    const [message, setMessage] = useState('');
    const [search, setSearch] = useState('');
    const [result, setResult] = useState(null);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        fetch('/api/admin/categories', {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        }).then(async response => {
            if (response.status === 401) return { signIn: true };
            if (response.status === 403) return { error: 'An administrator account is required.' };
            if (!response.ok) throw new Error();
            const { data } = await response.json();
            return { categories: data };
        }).then(setResult).catch(error => {
            if (error.name !== 'AbortError') setResult({ error: 'Could not load categories. Check that Laravel is running.' });
        });
        return () => controller.abort();
    }, [attempt]);

    const query = search.trim().toLowerCase();
    const visibleRows = (result?.categories ?? []).filter(category =>
        [category.name, category.description, category.slug].some(value => String(value ?? '').toLowerCase().includes(query)));
    const tableColumns = [...columns, {
        key: 'actions',
        label: 'Actions',
        render: category => (
            <div className="management-row-actions">
                <button type="button" title="Edit category" aria-label="Edit category" onClick={() => setAction({ mode: 'edit', category })}>
                    <i className="bi bi-pencil" aria-hidden="true" />
                </button>
                <button type="button" title="Delete category" aria-label="Delete category" onClick={() => setAction({ mode: 'delete', category })}>
                    <i className="bi bi-trash3" aria-hidden="true" />
                </button>
            </div>
        ),
    }];

    return (
        <AdminLayout title="Categories" description="Organize the categories in your GameCore catalog.">
            <section className="management-card" aria-label="Category list">
                {!result && <p role="status">Loading categories...</p>}
                {result?.signIn && <p>Please <a href="http://127.0.0.1:8000/admin/login" target="_blank" rel="noopener">sign in as admin</a>, then return here and retry.</p>}
                {result?.error && <p role="alert">{result.error}</p>}
                {(result?.signIn || result?.error) && <button onClick={() => { setResult(null); setAttempt(attempt + 1); }}>Retry</button>}
                {result?.categories && <>
                    <div className="management-toolbar">
                        <label className="management-search">
                            <i className="bi bi-search" aria-hidden="true" />
                            <input type="search" maxLength={100} aria-label="Search categories" placeholder="Search categories…" value={search} onChange={event => setSearch(event.target.value)} />
                        </label>
                        <button type="button" className="management-primary" data-add onClick={() => setAction({ mode: 'add' })}>
                            <i className="bi bi-plus-lg" aria-hidden="true" /> Add category
                        </button>
                    </div>
                    <p role="status" data-status>{message || (!visibleRows.length ? 'No categories found.' : '')}</p>
                    <DataTable label="Categories" columns={tableColumns} rows={visibleRows} />
                </>}
                {action && <CategoryForm action={action} onClose={() => setAction(null)} onSaved={notice => {
                    if (action.mode === 'add') setSearch('');
                    setAction(null);
                    setMessage(notice);
                    setAttempt(current => current + 1);
                }} />}
            </section>
        </AdminLayout>
    );
}
