import React, { useEffect, useState } from 'react';
import AuctionDetails from './AuctionDetails.jsx';
import AdminRecordPicker from '../components/AdminRecordPicker.jsx';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import DateField from '../components/DateField.jsx';
import NumberInput from '../components/NumberInput.jsx';
import ResourceDialog from '../components/ResourceDialog.jsx';
import { adminRequest } from '../adminRequest.js';

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

function auctionStatus(auction) {
    if (auction.status !== 'open') return auction.status;
    const now = Date.now();
    if (Date.parse(auction.ends_at) <= now) return 'ended';
    return Date.parse(auction.starts_at) > now ? 'scheduled' : 'open';
}

const columns = [
    { key: 'product', label: 'Product', render: ({ product }) => product ? <a className="management-back" href={'/products/' + product.id}>{product.name}</a> : '—' },
    { key: 'starting_price', label: 'Starting price', render: auction => Number(auction.starting_price).toFixed(2) + ' JOD' },
    { key: 'starts_at', label: 'Starts', render: auction => dateFormat.format(new Date(auction.starts_at)) },
    { key: 'ends_at', label: 'Ends', render: auction => dateFormat.format(new Date(auction.ends_at)) },
    { key: 'status', label: 'Status', render: auction => {
        const status = auctionStatus(auction);
        return <span className="management-status" data-state={status === 'open' ? 'active' : status === 'scheduled' ? 'pending' : status}>
            {status.charAt(0).toUpperCase() + status.slice(1)}
        </span>;
    } },
    { key: 'bids_count', label: 'Bids' },
];

function auctionValues(values, mode) {
    const toTimestamp = value => new Date(value).toISOString().replace('.000Z', '+00:00');
    const schedule = { cost_price: values.cost_price, starting_price: values.starting_price, starts_at: toTimestamp(values.starts_at), ends_at: toTimestamp(values.ends_at) };
    if (mode === 'existing') return { ...schedule, product_id: values.product_id };

    const data = new FormData();
    for (const [key, value] of Object.entries(schedule)) data.set(key, value);
    for (const field of ['name', 'sku', 'category_id', 'description', 'platform', 'cover']) {
        const key = 'new_product[' + field + ']';
        const value = values[key];
        if (value !== undefined && (!(value instanceof File) || value.size)) data.set(key, value);
    }
    return data;
}

function NewAuctionProduct({ categories }) {
    return <>
        <label>Product name<input name="new_product[name]" maxLength={255} required /></label>
        <label>SKU<input name="new_product[sku]" maxLength={255} required /></label>
        <label>Category<select name="new_product[category_id]" defaultValue="" required disabled={!categories?.length}>
            <option value="">{categories ? "Choose category" : "Loading categories…"}</option>
            {categories?.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select></label>
        <label>Platform<input name="new_product[platform]" maxLength={255} /></label>
        <label>Description<textarea name="new_product[description]" maxLength={10000} required /></label>
        <label className="management-fact-wide">Cover image (optional)<input type="file" name="new_product[cover]" accept="image/jpeg,image/png,image/webp" /></label>
        <small className="management-fact-wide">This used product will be listed through Auctions only.</small>
    </>;
}

export default function Auctions({ detailId }) {
    return detailId ? <AuctionDetails id={detailId} /> : <AuctionList />;
}

function AuctionList() {
    const initialQuery = new URLSearchParams(window.location.search);
    const [search, setSearch] = useState(() => (initialQuery.get('search') ?? '').slice(0, 100));
    const [status, setStatus] = useState(() => {
        const value = initialQuery.get('status');
        return ['scheduled', 'open', 'ended', 'cancelled'].includes(value) ? value : '';
    });
    const [page, setPage] = useState(() => {
        const initial = Number(initialQuery.get('page'));
        return Number.isSafeInteger(initial) && initial > 0 ? initial : 1;
    });
    const [result, setResult] = useState(null);
    const [revision, setRevision] = useState(0);
    const [error, setError] = useState('');
    const [feedback, setFeedback] = useState('');
    const [creating, setCreating] = useState(false);
    const [product, setProduct] = useState(null);
    const [productMode, setProductMode] = useState('existing');
    const [categories, setCategories] = useState(null);
    const [categoryError, setCategoryError] = useState('');
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    const params = new URLSearchParams();
    if (page > 1) params.set('page', page);
    if (search.trim()) params.set('search', search.trim());
    if (status) params.set('status', status);
    const listQuery = params.size ? '?' + params : '';

    useEffect(() => {
        const controller = new AbortController();
        adminRequest('auctions' + listQuery, { signal: controller.signal })
            .then(response => {
                if (page > response.last_page) setPage(response.last_page);
                else setResult(response);
                setError('');
            })
            .catch(failure => {
                if (failure.name !== 'AbortError') setError(failure.message);
            });
        return () => controller.abort();
    }, [page, listQuery, revision]);

    useEffect(() => {
        window.history.replaceState(window.history.state, '', '/auctions' + listQuery);
    }, [listQuery]);

    const listColumns = [...columns, { key: 'actions', label: 'Actions', render: auction => (
        <div className="management-row-actions">
            <button type="button" aria-label="View auction" title="View auction"
                onClick={() => window.location.assign('/auctions/' + auction.id + listQuery)}><i className="bi bi-eye" aria-hidden="true" /></button>
        </div>
    ) }];

    useEffect(() => {
        if (!creating || productMode !== 'new') return;
        const controller = new AbortController();
        setCategoryError('');
        setCategories(null);
        adminRequest('categories', { signal: controller.signal }).then(({ data }) => {
            if (!controller.signal.aborted) setCategories(data.filter(category => Boolean(Number(category.is_active))));
        }).catch(failure => { if (!controller.signal.aborted) setCategoryError(failure.message); });
        return () => controller.abort();
    }, [creating, productMode]);

    function closeCreator() {
        setCreating(false);
        setProduct(null);
        setProductMode('existing');
    }

    return <AdminLayout title="Auctions" description="Create auctions and track their schedule and bids.">
        <section className="management-card">
            <div className="management-toolbar">
                <label className="management-search"><i className="bi bi-search" aria-hidden="true" />
                    <input type="search" maxLength={100} aria-label="Search auctions" placeholder="Search auctions…" value={search}
                        onChange={event => { setSearch(event.target.value); setPage(1); setFeedback(''); }} />
                </label>
                <select aria-label="Filter by status" data-filter value={status}
                    onChange={event => { setStatus(event.target.value); setPage(1); setFeedback(''); }}>
                    <option value="">All statuses</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="open">Open</option>
                    <option value="ended">Ended</option>
                    <option value="cancelled">Cancelled</option>
                </select>
                <button type="button" className="management-primary" data-add onClick={() => { setFeedback(''); setCreating(true); }}>
                    <i className="bi bi-plus-lg" aria-hidden="true" /> Add auction
                </button>
            </div>
            {error && <p className="management-error" role="alert">{error}</p>}
            {!error && <p role="status" data-status>{feedback || (!result ? 'Loading auctions…' : !result.data.length ? 'No auctions found.' : '')}</p>}
            <DataTable label="Auctions" columns={listColumns} rows={error ? [] : result?.data ?? []} />
            {!error && result?.last_page > 1 && <nav className="management-pagination" aria-label="Auction pages">
                <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                <span>Page {page} of {result.last_page}</span>
                <button type="button" disabled={page >= result.last_page} onClick={() => setPage(page + 1)}>Next</button>
            </nav>}
            {creating && <ResourceDialog resource="auctions" singular="auction" action={{ mode: 'add' }}
                prepareValues={values => auctionValues(values, productMode)}
                submitDisabled={productMode === 'existing' ? !product : !categories?.length} onClose={closeCreator} onSaved={() => {
                    closeCreator();
                    setFeedback('Auction created. It will appear in the store during the scheduled window.');
                    setSearch('');
                    setStatus('');
                    setPage(1);
                    setRevision(value => value + 1);
                }}>
                {productMode === 'existing' && <AdminRecordPicker label="Product" name="product_id" endpoint="auctions/products"
                    detailKey="sku" searchOnFocus initialItem={product} placeholder="Search by product name or SKU…" onSelect={setProduct}
                    emptyMessage="No eligible products. Check that the product is active, used and available for auction." />}
                <div className="auction-product-mode management-fact-wide">
                    {productMode === 'new' && <strong>New used product</strong>}
                    <button type="button" className="management-primary" onClick={() => setProductMode(productMode === "existing" ? "new" : "existing")}>
                        <i className={productMode === 'existing' ? 'bi bi-plus-lg' : 'bi bi-arrow-left'} aria-hidden="true" />
                        {productMode === 'existing' ? 'Create used product' : 'Choose existing product'}
                    </button>
                </div>
                {productMode === 'new' && <NewAuctionProduct categories={categories} />}
                {productMode === "new" && categoryError && <p className="management-error management-fact-wide" role="alert">{categoryError}</p>}
                {productMode === "new" && categories?.length === 0 && <p className="management-fact-wide">Add or activate a category before creating an auction product.</p>}
                <label>Cost price (JOD)
                    <NumberInput key={productMode + product?.id} type="number" name="cost_price" min="0" max="99999999.99"
                        defaultValue={productMode === 'existing' ? product?.cost_price ?? '' : ''} step="0.01" required />
                </label>
                <label>Starting price (JOD)
                    <NumberInput type="number" name="starting_price" min="0.01" max="99999999.99" step="0.01" required />
                </label>
                <div className="gc-date-field"><DateField label="Starts at" name="starts_at" required /></div>
                <div className="gc-date-field"><DateField label="Ends at" name="ends_at" required /></div>
                <small className="management-fact-wide">Times are shown in {timezone}. {productMode === 'existing' && 'Scheduling reserves the product and removes it from regular checkout.'}</small>
            </ResourceDialog>}
        </section>
    </AdminLayout>;
}
