import NumberInput from '../components/NumberInput.jsx';
import React, { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import ResourceDialog from '../components/ResourceDialog.jsx';
import { adminRequest } from '../adminRequest.js';
import tables from '../admin-tables.json';

const endpoint = '/api/admin/products';
const [title, description, , , fieldsColumns, fields] = tables.products;
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' });

async function read(url, signal) {
    const response = await fetch(url, { headers: { Accept: 'application/json' }, signal });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(response.status === 401 ? 'Sign in as admin and reload this page.' : payload.message || 'Could not load products.');
    return payload;
}

function ProductFields({ product, categories, brands }) {
    const [highlights, setHighlights] = useState('');
    const [generating, setGenerating] = useState(false);
    const [descriptionError, setDescriptionError] = useState('');

    async function generateDescription(event) {
        const form = event.currentTarget.form;
        const name = form.elements.namedItem('name');
        const description = form.elements.namedItem('description');

        if (!name.value.trim()) {
            setDescriptionError('Enter the product name first.');
            name.focus();
            return;
        }
        if (description.value.trim() && !window.confirm('Replace the current description?')) return;

        const previousDescription = description.value;
        setGenerating(true);
        setDescriptionError('');
        try {
            const result = await adminRequest('products/generate-description', {
                method: 'POST',
                data: {
                    name: name.value.trim(),
                    highlights: highlights.trim() || null,
                    category: form.elements.namedItem('category_id').selectedOptions[0]?.value
                        ? form.elements.namedItem('category_id').selectedOptions[0].text : null,
                    brand: brands.find(brand => String(brand.id) === form.elements.namedItem('brand_id').value)?.name ?? null,
                    platform: form.elements.namedItem('platform').value.trim() || null,
                },
            });
            if (!result?.description?.trim()) throw new Error('No description was returned.');
            if (description.value === previousDescription) description.value = result.description;
        } catch (error) {
            setDescriptionError(error.message);
        } finally {
            setGenerating(false);
        }
    }

    return fields.map(([name, label, type]) => {
        const value = product?.[name] ?? (name === 'stock' ? 0 : '');
        const required = !type?.startsWith('optional');
        let control;
        if (name === 'brand') {
            return <label key={name}>{label}
                <select name="brand_id" defaultValue={product?.brand_id ?? ''}>
                    <option value="">No brand</option>
                    {brands.map(brand => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
                </select>
            </label>;
        }
        if (type === 'categories') {
            control = <select name={name} defaultValue={value} required><option value="">Choose category</option>
                {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>;
        } else if (type === 'boolean') {
            control = <select name={name} defaultValue={product && !Number(product.is_active) ? '0' : '1'}>
                <option value="1">Yes</option><option value="0">No</option>
            </select>;
        } else if (type === 'textarea') {
            return <div key={name} className="management-items" style={{ gridColumn: '1 / -1' }}>
                <label>{label}<textarea name={name} defaultValue={value} required maxLength={10000} /></label>
                <label htmlFor="description-highlights">Product highlights (optional)
                    <textarea id="description-highlights" value={highlights} maxLength={1200}
                        placeholder="Example: 1 TB SSD, disc edition, one controller included"
                        onChange={event => setHighlights(event.target.value)} />
                </label>
                <button type="button" className="management-primary" disabled={generating} onClick={generateDescription}>
                    <i className="bi bi-stars" aria-hidden="true" />{' '}
                    {generating ? 'Generating...' : 'Generate description'}
                </button>
                {descriptionError && <p className="management-error" role="alert">{descriptionError}</p>}
            </div>;
        } else {
            const number = type === 'number' || type?.endsWith('money');
            control = <NumberInput name={name} defaultValue={value} type={number ? 'number' : 'text'} required={required}
                min={number ? 0 : undefined} step={type?.endsWith('money') ? '0.01' : undefined} maxLength={number ? undefined : 255} />;
        }
        return <label key={name}>{label}{control}</label>;
    });
}

function ProductDetails({ id }) {
    const [product, setProduct] = useState(null);
    const [error, setError] = useState('');
    useEffect(() => {
        const controller = new AbortController();
        read(endpoint + '/' + encodeURIComponent(id), controller.signal)
            .then(result => setProduct(result.data))
            .catch(failure => { if (failure.name !== 'AbortError') setError(failure.message); });
        return () => controller.abort();
    }, [id]);
    const price = value => value == null ? null : Number(value).toFixed(2) + ' JOD';
    const facts = product && [
        ['SKU', product.sku], ['Category', product.category?.name], ['Brand', product.brand], ['Platform', product.platform],
        ['Price', price(product.price)], ['Sale price', price(product.sale_price)], ['Stock', product.stock],
        ['Status', Number(product.is_active) ? 'Active' : 'Hidden'], ['Description', product.description],
    ];
    return <AdminLayout title={product?.name ?? 'Product details'} activePage="Products" description="Catalog, pricing and inventory.">
        <section className="management-card product-details" aria-labelledby="record-facts">
            <header className="management-dialog-header">
                <h2 id="record-facts">Details</h2>
                <a className="dashboard-tool dashboard-insights-button" href="/products">Back to Products</a>
            </header>
            {error ? <p role="alert">{error}</p> : !facts ? <p role="status">Loading product...</p> : (
                <dl className="management-facts">{facts.map(([label, value]) => <div key={label} className={label === 'Description' ? 'management-fact-wide' : undefined}>
                    <dt>{label}</dt><dd>{value ?? '—'}</dd>
                </div>)}</dl>
            )}
        </section>
    </AdminLayout>;
}

export default function Products({ detailId }) {
    return detailId ? <ProductDetails id={detailId} /> : <ProductList />;
}

function ProductList() {
    const [search, setSearch] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [categories, setCategories] = useState([]);
    const [brands, setBrands] = useState(null);
    const [optionsError, setOptionsError] = useState('');
    const [page, setPage] = useState(1);
    const [revision, setRevision] = useState(0);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [action, setAction] = useState(null);

    useEffect(() => {
        const controller = new AbortController();
        Promise.all([
            read('/api/admin/categories', controller.signal),
            read('/api/admin/brands', controller.signal),
        ]).then(([categories, brands]) => {
            setCategories(categories.data);
            setBrands(brands.data);
        })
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
            <button type="button" aria-label="View product" title="View product" onClick={() => window.location.assign('/products/' + product.id)}><i className="bi bi-eye" aria-hidden="true" /></button>
            <button type="button" aria-label="Edit product" title="Edit product" disabled={!categories.length || brands === null} onClick={() => setAction({ mode: 'edit', record: product })}><i className="bi bi-pencil" aria-hidden="true" /></button>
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
                <button type="button" className="management-primary" data-add disabled={!categories.length || brands === null} onClick={() => setAction({ mode: 'add' })}>
                    <i className="bi bi-plus-lg" aria-hidden="true" /> Add product
                </button>
            </div>
            {(error || optionsError) && <p role="alert">{error || optionsError} <a href="/admin/login">Admin sign-in</a></p>}
            {!optionsError && !categories.length && result && <p role="status">Add a category before creating a product.</p>}
            {!error && <p role="status" data-status>{message || (!result ? 'Loading products...' : !result.data.length ? 'No products found.' : '')}</p>}
            <DataTable label="Products" columns={columns} rows={error ? [] : result?.data ?? []} />
            {!error && result?.last_page > 1 && <nav className="management-pagination" aria-label="Table pages">
                <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                <span>Page {page} of {result.last_page}</span>
                <button type="button" disabled={page >= result.last_page} onClick={() => setPage(page + 1)}>Next</button>
            </nav>}
            {action && <ResourceDialog resource="products" singular="product" action={action} onClose={() => setAction(null)} onSaved={notice => {
                if (action.mode === 'add') { setSearch(''); setCategoryId(''); setPage(1); }
                setAction(null);
                setMessage(notice);
                setRevision(current => current + 1);
            }}>
                <ProductFields product={action.record} categories={categories} brands={brands} />
            </ResourceDialog>}
        </section>
    </AdminLayout>;
}
