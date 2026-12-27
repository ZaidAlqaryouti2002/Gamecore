import React, { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import ResourceDialog from '../components/ResourceDialog.jsx';
import ProductEditor from './ProductEditor.jsx';
import tables from '../admin-tables.json';

const endpoint = '/api/admin/products';
const [title, description, , , fieldsColumns] = tables.products;
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' });

async function read(url, signal) {
    const response = await fetch(url, { headers: { Accept: 'application/json' }, signal });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(response.status === 401 ? 'Sign in as admin and reload this page.' : payload.message || 'Could not load products.');
    return payload;
}

function productListQuery(search, categoryId, page) {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (categoryId) params.set('category_id', categoryId);
    if (page > 1) params.set('page', page);
    return params.size ? '?' + params : '';
}

function ProductPhotos({ product }) {
    const images = product.image_urls ?? [];
    const primary = images[0];
    const [gallery, setGallery] = useState(null);
    const [selected, select] = useState(0);
    useEffect(() => {
        if (!primary) return;
        let current = true;
        import('../storefront/ProductGallery.jsx').then(({ viewsFor }) => {
            if (current) setGallery({ primary, views: viewsFor({ image: primary }) });
        }).catch(() => { /* Keep the product images if the extra gallery cannot load. */ });
        return () => { current = false; };
    }, [primary]);
    const extra = gallery?.primary === primary ? gallery?.views ?? [] : [];
    const sources = [...new Set([...images, ...extra.filter(view => !view.side).map(view => view.src)].filter(Boolean))];

    return <section className="admin-product-photos" aria-label="Product images">
        {sources.length ? <img className="admin-product-photo" src={sources[selected] ?? sources[0]} alt={product.name} />
            : <p className="admin-product-no-photo"><i className="bi bi-image" aria-hidden="true" /> No product image</p>}
        {sources.length > 1 && <div className="admin-product-thumbnails">
            {sources.map((source, index) => <button key={source} type="button"
                aria-label={'Show image ' + (index + 1)} aria-pressed={index === selected}
                onClick={() => select(index)}><img src={source} alt="" /></button>)}
        </div>}
    </section>;
}

function ProductFacts({ title, fields }) {
    return <section className="admin-product-facts">
        <h3>{title}</h3>
        <dl className="management-facts">{fields.map(([label, value]) => <div key={label}>
            <dt>{label}</dt><dd>{value ?? '—'}</dd>
        </div>)}</dl>
    </section>;
}

function ProductDetails({ id }) {
    const [product, setProduct] = useState(null);
    const [error, setError] = useState('');
    useEffect(() => {
        const controller = new AbortController();
        setError('');
        read(endpoint + '/' + encodeURIComponent(id), controller.signal)
            .then(result => setProduct(result.data))
            .catch(failure => { if (failure.name !== 'AbortError') setError(failure.message); });
        return () => controller.abort();
    }, [id]);

    const price = value => value == null ? null : Number(value).toFixed(2) + ' JOD';
    const active = Boolean(Number(product?.is_active));
    const updated = product?.updated_at ? dateFormat.format(new Date(product.updated_at)) : null;
    return <AdminLayout title={product?.name ?? 'Product details'} activePage="Products"
        description={updated ? 'Last updated ' + updated : undefined}>
        <div className="product-details admin-product-record">
            <nav className="admin-product-toolbar" aria-label="Product actions">
                <a className="dashboard-tool" href={'/products' + window.location.search}><i className="bi bi-arrow-left" aria-hidden="true" /> Back to Products</a>
                <div className="admin-product-actions">
                    {product?.store_visible && <a className="dashboard-tool" href={'/shop/product/' + encodeURIComponent(id)}><i className="bi bi-eye" aria-hidden="true" /> View in store</a>}
                    {product && !error && <a className="dashboard-tool dashboard-insights-button" href={'/products/' + encodeURIComponent(id) + '/edit' + window.location.search}>
                        <i className="bi bi-pencil" aria-hidden="true" /> Edit product
                    </a>}
                </div>
            </nav>
            <section className="management-card product-details" aria-label="Product details">
                {error ? <p role="alert">{error}</p> : !product ? <p role="status">Loading product…</p> : <>
                    <div className="admin-product-overview">
                        <ProductPhotos key={product.id} product={product} />
                        <div className="admin-product-summary">
                            <ProductFacts title="Pricing and inventory" fields={[
                                ['Sale method', Number(product.auction_only) ? 'Auction only' : 'Fixed price'],
                                ['Price', Number(product.auction_only) ? null : price(product.price)], ['Cost price', price(product.cost_price)], ['Sale price', price(product.sale_price)], ['Stock', product.stock],
                                ['Status', <span className="management-status" data-state={active ? 'active' : 'pending'}>{active ? 'Active' : 'Draft'}</span>],
                            ]} />
                            <ProductFacts title="Catalog" fields={[
                                ['SKU', product.sku], ['Category', product.category?.name], ['Brand', product.brand], ['Platform', product.platform],
                            ]} />
                        </div>
                    </div>
                    <section className="admin-product-facts admin-product-record-description">
                        <h3>Description</h3>
                        <p className="admin-product-description">{product.description || '—'}</p>
                    </section>
                </>}
            </section>
        </div>
    </AdminLayout>;
}

export default function Products({ detailId }) {
    if (detailId === 'new') return <ProductEditor />;
    if (detailId && window.location.pathname.split('/')[3] === 'edit') return <ProductEditor id={detailId} />;
    return detailId ? <ProductDetails id={detailId} /> : <ProductList />;
}

function ProductList() {
    const params = new URLSearchParams(window.location.search);
    const [search, setSearch] = useState(() => (params.get('search') ?? '').slice(0, 100));
    const [categoryId, setCategoryId] = useState(() => /^\d+$/.test(params.get('category_id') ?? '') ? params.get('category_id') : '');
    const [categories, setCategories] = useState([]);
    const [optionsError, setOptionsError] = useState('');
    const [page, setPage] = useState(() => {
        const initial = Number(params.get('page'));
        return Number.isSafeInteger(initial) && initial > 0 ? initial : 1;
    });
    const [revision, setRevision] = useState(0);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [action, setAction] = useState(null);

    useEffect(() => {
        const controller = new AbortController();
        read('/api/admin/categories', controller.signal).then(response => setCategories(response.data))
            .catch(failure => { if (failure.name !== 'AbortError') setOptionsError(failure.message); });
        return () => controller.abort();
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        const params = new URLSearchParams({ page });
        if (search.trim()) params.set('search', search.trim());
        if (categoryId) params.set('category_id', categoryId);
        setError('');
        read(endpoint + '?' + params, controller.signal).then(payload => {
            if (page > payload.last_page) setPage(payload.last_page);
            else setResult(payload);
        }).catch(failure => { if (failure.name !== 'AbortError') setError(failure.message); });
        return () => controller.abort();
    }, [page, search, categoryId, revision]);

    const listQuery = productListQuery(search, categoryId, page);
    useEffect(() => {
        window.history.replaceState(window.history.state, '', '/products' + listQuery);
    }, [listQuery]);

    const columns = fieldsColumns.map(([key, label]) => ({
        key, label,
        render: product => {
            if (key === 'category.name') return product.category?.name ?? '—';
            if (key === 'updated_at') return product.updated_at ? dateFormat.format(new Date(product.updated_at)) : '—';
            if (key === 'is_active') {
                const active = Boolean(Number(product.is_active));
                return <span className="management-status" data-state={active ? 'active' : 'hidden'}>{active ? 'Active' : 'Hidden'}</span>;
            }
            return product[key] ?? '—';
        },
    }));
    columns.push({ key: 'actions', label: 'Actions', render: product => (
        <div className="management-row-actions">
            <button type="button" aria-label="View product" title="View product" onClick={() => window.location.assign('/products/' + product.id + listQuery)}><i className="bi bi-eye" aria-hidden="true" /></button>
            <button type="button" aria-label="Edit product" title="Edit product" onClick={() => window.location.assign('/products/' + product.id + '/edit' + listQuery)}><i className="bi bi-pencil" aria-hidden="true" /></button>
            <button type="button" aria-label="Delete product" title="Delete product" onClick={() => setAction({ mode: 'delete', record: product })}><i className="bi bi-trash3" aria-hidden="true" /></button>
        </div>
    ) });

    return <AdminLayout title={title} description={description}>
        <section className="management-card">
            <div className="management-toolbar">
                <label className="management-search"><i className="bi bi-search" aria-hidden="true" />
                    <input type="search" maxLength={100} aria-label="Search products" placeholder="Search products…" value={search}
                        onChange={event => { setSearch(event.target.value); setPage(1); setMessage(''); }} />
                </label>
                <select aria-label="Filter by category" data-filter value={categoryId}
                    onChange={event => { setCategoryId(event.target.value); setPage(1); setMessage(''); }}>
                    <option value="">All categories</option>
                    {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
                <button type="button" className="management-primary" data-add onClick={() => window.location.assign('/products/new' + listQuery)}>
                    <i className="bi bi-plus-lg" aria-hidden="true" /> Add product
                </button>
            </div>
            {(error || optionsError) && <p role="alert">{error || optionsError} <a href="/admin/login">Admin sign-in</a></p>}
            {!optionsError && !categories.length && result && <p role="status">Add an active category before publishing a product.</p>}
            {!error && <p role="status" data-status>{message || (!result ? 'Loading products...' : !result.data.length ? 'No products found.' : '')}</p>}
            <DataTable label="Products" columns={columns} rows={error ? [] : result?.data ?? []} />
            {!error && result?.last_page > 1 && <nav className="management-pagination" aria-label="Table pages">
                <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                <span>Page {page} of {result.last_page}</span>
                <button type="button" disabled={page >= result.last_page} onClick={() => setPage(page + 1)}>Next</button>
            </nav>}
            {action && <ResourceDialog resource="products" singular="product" action={action} onClose={() => setAction(null)} onSaved={notice => {
                setAction(null);
                setMessage(notice);
                setRevision(current => current + 1);
            }} />}
        </section>
    </AdminLayout>;
}
