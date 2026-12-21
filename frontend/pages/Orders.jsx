import React, { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import ResourceDialog from '../components/ResourceDialog.jsx';
import OrderFields, { OrderItems, prepareOrder } from '../components/OrderFields.jsx';
import tables from '../admin-tables.json';

const endpoint = '/api/admin/orders';
const [title, description, , , fieldsColumns, , filter] = tables.orders;
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' });

const money = value => Number(value).toFixed(2);
const displayStatus = value => value ? (value[0].toUpperCase() + value.slice(1)).replaceAll('_', ' ') : '—';
const eventDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

async function read(url, signal) {
    const response = await fetch(url, { headers: { Accept: 'application/json' }, signal });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(response.status === 401 ? 'Sign in as admin and reload this page.' : payload.message || 'Could not load orders.');
    return payload;
}

function StatusHistory({ events }) {
    return <section className="management-card admin-order-history" aria-labelledby="order-status-history">
        <h2 id="order-status-history">Status history</h2>
        {events.length ? <ol>
            {events.map(event => <li key={event.id}>
                <div><strong>{displayStatus(event.status)}</strong>
                    {event.previous_status && <span>From {displayStatus(event.previous_status)}</span>}
                </div>
                {event.created_at && <time dateTime={event.created_at}>{eventDate.format(new Date(event.created_at))}</time>}
            </li>)}
        </ol> : <p>No status changes have been recorded yet.</p>}
    </section>;
}

function OrderDetails({ id }) {
    const [order, setOrder] = useState(null);
    const [editing, setEditing] = useState(false);
    const [revision, setRevision] = useState(0);
    const [notice, setNotice] = useState('');
    const [error, setError] = useState('');
    useEffect(() => {
        const controller = new AbortController();
        read(endpoint + '/' + encodeURIComponent(id), controller.signal)
            .then(result => { setOrder(result.data); setError(''); })
            .catch(failure => { if (failure.name !== 'AbortError') setError(failure.message); });
        return () => controller.abort();
    }, [id, revision]);
    const facts = order && [
        ['Recipient', order.recipient_name], ['Phone', order.phone], ['City', order.city],
        ['Shipping address', order.shipping_address], ['Status', displayStatus(order.status)],
        ['Tracking number', order.tracking_number],
        ['Payment method', order.payment_method?.toUpperCase()], ['Payment status', displayStatus(order.payment_status)],
        ['Total', money(order.total) + ' JOD'], ['Notes', order.notes],
        ['Order items', <OrderItems items={order.items} />],
    ];
    return <AdminLayout title={order ? '#GC-' + order.id : 'Order details'} activePage="Orders" description="Delivery, payment and order items.">
        <div className="admin-order-details">
            <section className="management-card product-details" aria-labelledby="record-facts">
                <header className="management-dialog-header">
                    <h2 id="record-facts">Details</h2>
                    <div className="admin-product-actions">
                        <a className="dashboard-tool" href="/orders"><i className="bi bi-arrow-left" aria-hidden="true" /> Back to Orders</a>
                        {order && !error && <button type="button" className="management-primary" onClick={() => setEditing(true)}>
                            <i className="bi bi-pencil" aria-hidden="true" /> Edit order
                        </button>}
                    </div>
                </header>
                {notice && <p role="status">{notice}</p>}
                {error ? <p role="alert">{error}</p> : !facts ? <p role="status">Loading order...</p> : (
                    <dl className="management-facts">{facts.map(([label, value]) => <div key={label} className={['Shipping address', 'Notes', 'Order items'].includes(label) ? 'management-fact-wide' : undefined}>
                        <dt>{label}</dt><dd>{(value || null) ?? '—'}</dd>
                    </div>)}</dl>
                )}
                {editing && <ResourceDialog resource="orders" singular="order" action={{ mode: "edit", record: order }}
                    onClose={() => setEditing(false)} onSaved={message => {
                        setEditing(false);
                        setNotice(message);
                        setRevision(value => value + 1);
                    }}><OrderFields order={order} /></ResourceDialog>}
            </section>
            {order && !error && <StatusHistory events={order.status_history ?? []} />}
        </div>
    </AdminLayout>;
}

export default function Orders({ detailId }) {
    return detailId ? <OrderDetails id={detailId} /> : <OrderList />;
}

function OrderList() {
    const [status, setStatus] = useState('');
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
        if (status) params.set('status', status);
        setError('');
        read(endpoint + '?' + params, controller.signal).then(payload => {
            if (page > payload.last_page) setPage(payload.last_page);
            else setResult(payload);
        }).catch(failure => { if (failure.name !== 'AbortError') setError(failure.message); });
        return () => controller.abort();
    }, [page, search, status, revision]);

    async function openAction(mode, order) {
        if (opening) return;
        setOpening(true);
        setActionError('');
        try {
            if (mode === 'add') {
                const lookups = await read('/api/admin/lookups?include=users');
                setAction({ mode, lookups });
            } else {
                const payload = await read(endpoint + '/' + order.id);
                setAction({ mode, record: payload.data });
            }
        } catch (failure) {
            setActionError(failure.message);
        } finally {
            setOpening(false);
        }
    }

    const columns = fieldsColumns.map(([key, label]) => ({
        key, label,
        render: order => {
            if (key === 'updated_at') return order.updated_at ? dateFormat.format(new Date(order.updated_at)) : '—';
            if (key === 'total') return money(order.total);
            if (key === 'status') return <span className="management-status" data-state={order.status}>{displayStatus(order.status)}</span>;
            return order[key] ?? '—';
        },
    }));
    columns.push({ key: 'actions', label: 'Actions', render: order => (
        <div className="management-row-actions">
            <button type="button" aria-label="View order" title="View order" onClick={() => window.location.assign('/orders/' + order.id)}><i className="bi bi-eye" aria-hidden="true" /></button>
            <button type="button" aria-label="Edit order" title="Edit order" disabled={opening} onClick={() => openAction('edit', order)}><i className="bi bi-pencil" aria-hidden="true" /></button>
            <button type="button" aria-label="Delete order" title="Delete order" onClick={() => setAction({ mode: 'delete', record: order })}><i className="bi bi-trash3" aria-hidden="true" /></button>
        </div>
    ) });

    return <AdminLayout title={title} description={description}>
        <section className="management-card">
            <div className="management-toolbar">
                <label className="management-search"><i className="bi bi-search" aria-hidden="true" />
                    <input type="search" maxLength={100} aria-label="Search orders" placeholder="Search orders…" value={search}
                        onChange={event => { setSearch(event.target.value); setPage(1); setMessage(''); }} />
                </label>
                <select data-filter aria-label={filter[1]} value={status} onChange={event => {
                    setStatus(event.target.value); setPage(1); setMessage('');
                }}>
                    <option value="">{filter[1]}</option>
                    {filter[2].map(value => <option key={value} value={value}>{displayStatus(value)}</option>)}
                </select>
                <button type="button" className="management-primary" data-add disabled={opening || Boolean(error)} onClick={() => openAction('add')}>
                    <i className="bi bi-plus-lg" aria-hidden="true" /> Add order
                </button>
            </div>
            {actionError && <p role="alert">{actionError}</p>}
            {(error) && <p role="alert">{error} <a href="/admin/login" target="_blank" rel="noopener">Admin sign-in</a></p>}
            {!error && <p role="status" data-status>{message || (!result ? 'Loading orders...' : !result.data.length ? 'No orders found.' : '')}</p>}
            <DataTable label="Orders" columns={columns} rows={error ? [] : result?.data ?? []} />
            {!error && result?.last_page > 1 && <nav className="management-pagination" aria-label="Table pages">
                <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                <span>Page {page} of {result.last_page}</span>
                <button type="button" disabled={page >= result.last_page} onClick={() => setPage(page + 1)}>Next</button>
            </nav>}
            {action && <ResourceDialog resource="orders" singular="order" action={action} prepareValues={values => prepareOrder(values, action.mode)} onClose={() => setAction(null)} onSaved={notice => {
                if (action.mode === 'add') { setSearch(''); setStatus(''); setPage(1); }
                setAction(null);
                setMessage(notice);
                setRevision(current => current + 1);
            }}>
                <OrderFields order={action.record} lookups={action.lookups} />
            </ResourceDialog>}
        </section>
    </AdminLayout>;
}
