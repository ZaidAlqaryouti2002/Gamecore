import NumberInput from '../components/NumberInput.jsx';
import React, { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import AdminRecordPicker from '../components/AdminRecordPicker.jsx';
import DataTable from '../components/DataTable.jsx';
import ResourceDialog from '../components/ResourceDialog.jsx';
import tables from '../admin-tables.json';

const endpoint = '/api/admin/reviews';
const [title, description, , , fieldsColumns, , filter] = tables.reviews;
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' });


async function read(url, signal) {
    const response = await fetch(url, { headers: { Accept: 'application/json' }, signal });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(response.status === 401 ? 'Sign in as admin and reload this page.' : payload.message || 'Could not load reviews.');
    return payload;
}

function prepareReview(values) {
    if (!values.user_id || !values.product_id) throw new Error('Choose a customer and a product.');
    return values;
}

function ReviewFields({ review }) {
    return <>
        <AdminRecordPicker label="Customer" name="user_id" endpoint="lookups/customers" detailKey="email"
            initialItem={review?.user} placeholder="Search by customer name or email…" emptyMessage="No customers found." />
        <AdminRecordPicker label="Product" name="product_id" endpoint="lookups/review-products" detailKey="sku"
            initialItem={review?.product} placeholder="Search by product name or SKU…" emptyMessage="No products found." />
        <label>Rating (1–5)<NumberInput name="rating" type="number" min={1} max={5} required defaultValue={review?.rating} /></label>
        <label>Comment<textarea name="comment" maxLength={5000} defaultValue={review?.comment ?? ''} /></label>
        <label>Visible<select name="is_visible" defaultValue={review && !Number(review.is_visible) ? '0' : '1'}>
            <option value="1">Yes</option><option value="0">No</option>
        </select></label>
    </>;
}

export default function Reviews() {
    const [visibility, setVisibility] = useState('');
    const [opening, setOpening] = useState(false);
    const [actionError, setActionError] = useState('');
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
        if (visibility !== '') params.set('is_visible', visibility);
        setError('');
        read(endpoint + '?' + params, controller.signal).then(payload => {
            if (page > payload.last_page) setPage(payload.last_page);
            else setResult(payload);
        }).catch(failure => { if (failure.name !== 'AbortError') setError(failure.message); });
        return () => controller.abort();
    }, [page, search, visibility, revision]);

    async function openAction(mode, review) {
        if (opening) return;
        setOpening(true);
        setActionError('');
        try {
            const payload = mode === 'edit' ? await read(endpoint + '/' + review.id) : null;
            setAction({ mode, record: payload?.data });
        } catch (failure) {
            setActionError(failure.message);
        } finally {
            setOpening(false);
        }
    }

    const columns = fieldsColumns.map(([key, label]) => ({
        key, label,
        render: review => {
            if (key === 'updated_at') return review.updated_at ? dateFormat.format(new Date(review.updated_at)) : '—';
            if (key === 'is_visible') {
                const visible = Boolean(Number(review.is_visible));
                return <span className="management-status" data-state={visible ? 'visible' : 'hidden'}>{visible ? 'Visible' : 'Hidden'}</span>;
            }
            return key.split('.').reduce((value, part) => value?.[part], review) ?? '—';
        },
    }));
    columns.push({ key: 'actions', label: 'Actions', render: review => (
        <div className="management-row-actions">
            <button type="button" aria-label="Edit review" title="Edit review" disabled={opening} onClick={() => openAction('edit', review)}><i className="bi bi-pencil" aria-hidden="true" /></button>
            <button type="button" aria-label="Delete review" title="Delete review" onClick={() => setAction({ mode: 'delete', record: review })}><i className="bi bi-trash3" aria-hidden="true" /></button>
        </div>
    ) });

    return <AdminLayout title={title} description={description}>
        <section className="management-card">
            <div className="management-toolbar">
                <label className="management-search"><i className="bi bi-search" aria-hidden="true" />
                    <input type="search" maxLength={100} aria-label="Search reviews" placeholder="Search reviews…" value={search}
                        onChange={event => { setSearch(event.target.value); setPage(1); setMessage(''); }} />
                </label>
                <select data-filter aria-label={filter[1]} value={visibility} onChange={event => {
                    setVisibility(event.target.value); setPage(1); setMessage('');
                }}>
                    <option value="">{filter[1]}</option>
                    {filter[2].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                <button type="button" className="management-primary" data-add disabled={opening || Boolean(error)} onClick={() => openAction('add')}>
                    <i className="bi bi-plus-lg" aria-hidden="true" /> Add review
                </button>
            </div>
            {actionError && <p role="alert">{actionError}</p>}
            {(error) && <p role="alert">{error} <a href="/admin/login" target="_blank" rel="noopener">Admin sign-in</a></p>}
            {!error && <p role="status" data-status>{message || (!result ? 'Loading reviews...' : !result.data.length ? 'No reviews found.' : '')}</p>}
            <DataTable label="Reviews" columns={columns} rows={error ? [] : result?.data ?? []} />
            {!error && result?.last_page > 1 && <nav className="management-pagination" aria-label="Table pages">
                <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                <span>Page {page} of {result.last_page}</span>
                <button type="button" disabled={page >= result.last_page} onClick={() => setPage(page + 1)}>Next</button>
            </nav>}
            {action && <ResourceDialog resource="reviews" singular="review" action={action} prepareValues={prepareReview} onClose={() => setAction(null)} onSaved={notice => {
                if (action.mode === 'add') { setSearch(''); setVisibility(''); setPage(1); }
                setAction(null);
                setMessage(notice);
                setRevision(current => current + 1);
            }}>
                {action.mode !== 'delete' && <ReviewFields review={action.record} />}
            </ResourceDialog>}
        </section>
    </AdminLayout>;
}
