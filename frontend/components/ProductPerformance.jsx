import React, { useState } from 'react';
import DataTable from './DataTable.jsx';

const pageSize = 10;
const signedUnits = new Intl.NumberFormat('en', { signDisplay: 'exceptZero' });

export function SalesChange({ current, previous }) {
    const difference = current - previous;
    return <span className="dashboard-sales-change" data-direction={Math.sign(difference)}>{signedUnits.format(difference)}</span>;
}

const columns = [
    { key: 'name', label: 'Product', render: product => <a href={'/products/' + product.id}>{product.name}</a> },
    { key: 'sku', label: 'SKU' },
    { key: 'units_sold', label: 'Units Sold' },
    { key: 'previous_units_sold', label: 'Previous Period' },
    { key: 'change', label: 'Change (Units)', render: product => <SalesChange current={product.units_sold} previous={product.previous_units_sold} /> },
    { key: 'stock', label: 'Current Stock' },
];
const sorts = {
    sales: { label: 'Top selling', compare: (a, b) => b.units_sold - a.units_sold },
    lowestSales: { label: 'Fewest sold', compare: (a, b) => a.units_sold - b.units_sold },
    lowStock: { label: 'Lowest stock', compare: (a, b) => a.stock - b.stock },
    highStock: { label: 'Highest stock', compare: (a, b) => b.stock - a.stock },
    name: { label: 'Name A–Z', compare: (a, b) => a.name.localeCompare(b.name) },
};

export default function ProductPerformance({ products }) {
    const [query, setQuery] = useState('');
    const [sort, setSort] = useState('sales');
    const [page, setPage] = useState(1);
    const term = query.trim().toLowerCase();
    const matches = products.filter(product => [product.name, product.sku].some(value => value?.toLowerCase().includes(term)))
        .sort((a, b) => sorts[sort].compare(a, b) || a.name.localeCompare(b.name) || a.id - b.id);
    const pageCount = Math.ceil(matches.length / pageSize);
    const rows = matches.slice((page - 1) * pageSize, page * pageSize);

    return <section className="management-card dashboard-product-performance" aria-labelledby="product-performance-title">
        <h3 id="product-performance-title">Product performance</h3>
        <div className="management-toolbar">
            <label className="management-search"><i className="bi bi-search" aria-hidden="true" />
                <input type="search" aria-label="Search products by name or SKU" placeholder="Search name or SKU…" value={query}
                    onChange={event => { setQuery(event.target.value); setPage(1); }} />
            </label>
            <label>Sort by <select value={sort} onChange={event => { setSort(event.target.value); setPage(1); }}>
                {Object.entries(sorts).map(([value, option]) => <option key={value} value={value}>{option.label}</option>)}
            </select></label>
        </div>
        {rows.length ? <DataTable label="Product performance" columns={columns} rows={rows} />
            : <p role="status">{products.length ? 'No products match your search.' : 'No products in the catalog.'}</p>}
        {pageCount > 1 && <nav className="management-pagination" aria-label="Product performance pages">
            <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span aria-live="polite">{page} of {pageCount}</span>
            <button type="button" disabled={page === pageCount} onClick={() => setPage(page + 1)}>Next</button>
        </nav>}
    </section>;
}
