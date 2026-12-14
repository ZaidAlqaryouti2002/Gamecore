import { matchesCatalogSearch, catalogSearchScore } from './catalogSearch.js';
import React, { useState } from 'react';
import CatalogFilters from './CatalogFilters.jsx';
import { ProductGrid } from './ProductCard.jsx';
import { Button, CatalogStatus, EmptyState, Icon } from './StoreControls.jsx';
import { discount, productOptions, shop } from './storefrontData.js';

const options = {
    consoles: { title: 'Consoles', description: 'Find your next console from PlayStation, Xbox, or Nintendo.', defaultOpen: ['brand'], fields: [['brand', 'Brand']] },
    games: { title: 'Games', description: 'Find your next game by platform.', defaultOpen: ['platform', 'genre'], fields: [['platform', 'Platform'], ['genre', 'Genre']] },
    accessories: { title: 'Accessories', description: 'Find gear that fits the way you play.', defaultOpen: ['type', 'platform'], fields: [['type', 'Type'], ['platform', 'Platform'], ['brand', 'Brand']] },
    deals: { title: 'Deals', description: 'Current deals on games, consoles, and gear.', defaultOpen: ['category'], fields: [['category', 'Category'], ['brand', 'Brand']] },
    catalog: { title: 'Shop', description: 'Browse consoles, games, and accessories.', defaultOpen: ['category', 'platform'], fields: [['category', 'Category'], ['platform', 'Platform'], ['brand', 'Brand']] },
};
const platforms = { PlayStation: /playstation|ps[345]|sony/i, Xbox: /xbox|microsoft/i, Nintendo: /nintendo|switch/i, PC: /\bpc\b/i };
const catalogShortcuts = [
    ['All', 'bag', 'catalog'],
    ['PlayStation', 'playstation', 'catalog', 'PlayStation'],
    ['Xbox', 'xbox', 'catalog', 'Xbox'],
    ['Nintendo', 'nintendo-switch', 'catalog', 'Nintendo'],
    ['PC Gaming', 'pc-display', 'catalog', 'PC'],
    ['Accessories', 'headphones', 'accessories'],
];

function CatalogShortcuts({ page, platform }) {
    return <nav className="store-catalog-shortcuts" aria-label="Browse by platform or category">
        {catalogShortcuts.map(([label, icon, destination, platformFilter]) => {
            const href = shop(destination) + (platformFilter ? '?' + new URLSearchParams({ platform: platformFilter }) : '');
            const current = platformFilter
                ? platform === platformFilter && page !== 'accessories'
                : page === destination && (!platform || destination === 'accessories');
            return <a key={label} href={href} aria-current={current ? 'page' : undefined}>
                <span className="store-catalog-shortcut-icon"><Icon name={icon} /></span>
                <span>{label}</span>
            </a>;
        })}
    </nav>;
}

const sorts = {
    newest: (a, b) => Number(b.id) - Number(a.id),
    'price-low': (a, b) => Number(a.price) - Number(b.price),
    'price-high': (a, b) => Number(b.price) - Number(a.price),
    name: (a, b) => a.name.localeCompare(b.name),
    discount: (a, b) => discount(b) - discount(a),
};
const perPage = 6;

export default function Catalog({ page, catalog, cart }) {
    const { title, description, fields, defaultOpen } = options[page];
    const params = new URLSearchParams(window.location.search);
    const query = params.get('q')?.trim() ?? '';
    const [localSearch, setLocalSearch] = useState('');
    const [platform, setPlatform] = useState(() => params.get('platform'));
    const platformPattern = Object.hasOwn(platforms, platform) ? platforms[platform] : null;
    const emptyFilters = () => ({ min: '', max: '', ...(page === 'deals' && { discount: '0' }) });
    const [filters, setFilters] = useState(emptyFilters);
    const [draft, setDraft] = useState(filters);
    const [sort, setSort] = useState(params.get('sort') === 'newest' ? 'newest' : 'featured');
    const [open, setOpen] = useState(false);
    const [resultPage, setResultPage] = useState(1);

    const products = catalog.products.filter(product => {
        if (page === 'deals' && discount(product) <= 0) return false;
        if (page !== 'deals' && page !== 'catalog' && product.category !== page) return false;
        if (platformPattern && !platformPattern.test([product.name, product.brand, ...productOptions(product, 'platform')].join(' '))) return false;
        return matchesCatalogSearch(product, query);
    });
    const min = Number(filters.min);
    const max = filters.max === '' ? Infinity : Number(filters.max);
    const invalid = Number(draft.min) < 0 || (draft.max !== '' && Number(draft.min) > Number(draft.max));
    const results = products.filter(product =>
        matchesCatalogSearch(product, localSearch) &&
        (Number(product.price) >= min && Number(product.price) <= max) &&
        discount(product) >= Number(filters.discount ?? 0) &&
        fields.every(([key]) => !filters[key]?.length || productOptions(product, key).some(value => filters[key].includes(value))) &&
        (!filters.availability?.length || filters.availability.includes(Number(product.stock) > 0 ? 'in' : 'out'))
    );
    if (Object.hasOwn(sorts, sort)) results.sort(sorts[sort]);
    else if (query || localSearch.trim()) {
        const relevance = new Map(results.map(product => [product.id,
            catalogSearchScore(product, query) + catalogSearchScore(product, localSearch)]));
        results.sort((a, b) => relevance.get(b.id) - relevance.get(a.id));
    }
    const pageCount = Math.ceil(results.length / perPage);
    const resultTitle = query ? `Results for “${query}”` : platformPattern ? platform + ' products' : page === 'catalog' ? 'All products' : 'All ' + title;

    function change(key, value) {
        setDraft(previous => ({ ...previous, [key]: value }));
    }
    const applied = fields.flatMap(([key, label]) => (filters[key] ?? []).map(value =>
        [key, key === 'category' ? value[0].toUpperCase() + value.slice(1) : value, value, label]));
    for (const availability of filters.availability ?? []) {
        applied.push(['availability', availability === 'in' ? 'In stock' : 'Out of stock', availability]);
    }
    if (filters.min !== '') applied.push(['min', 'From JOD ' + filters.min]);
    if (filters.max !== '') applied.push(['max', 'Up to JOD ' + filters.max]);
    if (Number(filters.discount) > 0) applied.push(['discount', filters.discount + '% off or more']);
    if (platformPattern) applied.unshift(['shortcut', platform, undefined, 'Platform']);

    function clearPlatform() {
        const url = new URL(window.location.href);
        url.searchParams.delete('platform');
        window.history.replaceState(window.history.state, '', url);
        setPlatform(null);
    }

    function updateFilters(next) {
        setFilters(next);
        setDraft(next);
        setResultPage(1);
    }

    function removeFilter(key, value) {
        if (key === 'shortcut') {
            clearPlatform();
            setResultPage(1);
            return;
        }
        const next = { ...filters };
        if (Array.isArray(next[key])) next[key] = next[key].filter(option => option !== value);
        else next[key] = emptyFilters()[key];
        updateFilters(next);
    }

    function clearAll() {
        if (platformPattern) clearPlatform();
        updateFilters(emptyFilters());
    }

    function reset() {
        setDraft(emptyFilters());
    }
    function apply() {
        if (invalid) return;
        setFilters(draft);
        setOpen(false);
        setResultPage(1);
    }

    return <>
        <section className="store-results-heading" data-category={page}>
            <div><h1>{title}</h1><p>{description}</p></div>
        </section>
        {page !== 'deals' && <CatalogShortcuts page={page} platform={platformPattern ? platform : null} />}
        <CatalogStatus catalog={catalog}>
            <div className="store-catalog-layout">
                <CatalogFilters {...{ products, fields, defaultOpen, selections: draft, change, reset, apply, invalid, open, setOpen }} currency="JOD" />
                <section aria-labelledby="store-catalog-heading">
                    <div className="store-catalog-toolbar">
                        <div><h2 id="store-catalog-heading">{resultTitle}</h2>
                            <p role="status">{results.length} {results.length === 1 ? 'product' : 'products'}</p></div>
                        <div className="store-catalog-actions">
                            <Button className="store-filter-trigger" variant="outline" onClick={() => setOpen(true)} aria-haspopup="dialog"><Icon name="sliders" /> Filters{applied.length > 0 && ` (${applied.length})`}</Button>
                            <input className="store-catalog-search" type="search" aria-label="Smart search this catalog"
                                placeholder="Smart search…" value={localSearch}
                                onChange={event => { setLocalSearch(event.target.value); setResultPage(1); }} />
                            <label className="store-sort">Sort by
                            <select value={sort} onChange={event => { setSort(event.target.value); setResultPage(1); }}>
                                <option value="featured">Featured</option>
                                <option value="newest">Newest additions</option>
                                <option value="price-low">Price: Low to High</option>
                                <option value="price-high">Price: High to Low</option>
                                <option value="name">Name: A to Z</option>
                                {page === 'deals' && <option value="discount">Biggest Discount</option>}
                            </select>
                            </label>
                        </div>
                    </div>
                    {applied.length > 0 && <div className="store-applied-filters" role="group" aria-label="Applied filters">
                        {applied.map(([key, label, value, group]) => <button key={key + ':' + (value ?? '')} type="button"
                            className="store-filter-chip" aria-label={`Remove ${group ? group + ': ' : ''}${label}`} onClick={() => removeFilter(key, value)}>
                            {label}<Icon name="x-lg" />
                        </button>)}
                        <button type="button" className="store-filter-more" onClick={clearAll}>Clear all</button>
                    </div>}
                    {results.length ? <ProductGrid products={results.slice((resultPage - 1) * perPage, resultPage * perPage)} cart={cart} />
                        : <EmptyState title="No products found">Try another search or adjust your filters.</EmptyState>}
                    {pageCount > 1 && <nav className="store-pagination" aria-label="Catalog pages">
                        {Array.from({ length: pageCount }, (_, index) => <Button key={index} variant={resultPage === index + 1 ? 'primary' : 'outline'}
                            aria-label={'Page ' + (index + 1)} aria-current={resultPage === index + 1 ? 'page' : undefined}
                            onClick={() => setResultPage(index + 1)}>{index + 1}</Button>)}
                    </nav>}
                </section>
            </div>
        </CatalogStatus>
    </>;
}
