import { matchesCatalogSearch, catalogSearchScore } from './catalogSearch.js';
import React, { useState } from 'react';
import CatalogFilters from './CatalogFilters.jsx';
import { ProductGrid } from './ProductCard.jsx';
import { Button, CatalogStatus, EmptyState, Icon, Pagination } from './StoreControls.jsx';
import { categoryLabel, accessoryTypes, discount, isAvailableDeal, isHandheld, productOptions, paginateCards, shop } from './storefrontData.js';

const options = {
    'gaming-devices': { title: 'Gaming Devices', description: 'Browse home consoles and handhelds.', defaultOpen: ['brand', 'availability'], fields: [['brand', 'Brand']] },
    games: { title: 'Games', description: 'Find your next game by platform.', defaultOpen: ['platform', 'genre'], fields: [['platform', 'Platform'], ['genre', 'Genre']] },
    accessories: { title: 'Accessories', description: 'Find gear that fits the way you play.', defaultOpen: ['type', 'platform'], fields: [['type', 'Type'], ['platform', 'Platform'], ['brand', 'Brand']] },
    deals: { title: 'Deals', description: 'Current deals on games, gaming devices, and gear.', defaultOpen: ['category'], fields: [['category', 'Category'], ['brand', 'Brand']] },
    catalog: { title: 'Shop', description: 'Browse gaming devices, games, and accessories.', defaultOpen: ['category', 'platform'], fields: [['category', 'Category'], ['platform', 'Platform'], ['brand', 'Brand']] },
};
const platforms = { PlayStation: /playstation|ps[345]|sony/i, Xbox: /xbox|microsoft/i, Nintendo: /nintendo|switch|\bwii\b|gamecube|\b3ds\b/i, Handheld: /\bhandheld\b/i };
const catalogShortcuts = [
    ['All', 'bag'],
    ['PlayStation', 'playstation', 'PlayStation'],
    ['Xbox', 'xbox', 'Xbox'],
    ['Nintendo', 'nintendo-switch', 'Nintendo'],
    ['Handheld', 'tablet-landscape', 'Handheld'],
];

function accessoryShortcuts(products) {
    const types = new Set(products.filter(item => item.category === 'accessories').map(item => item.type));
    return [
        [null, 'All', 'bag'],
        ...accessoryTypes,
        ...[['Mouse', 'Mice', 'mouse'], ['Microphone', 'Microphones', 'mic']].filter(([type]) => types.has(type)),
    ];
}

function AccessoryShortcuts({ selected = [], shortcuts }) {
    return <nav className="store-catalog-shortcuts" aria-label="Browse by accessory type">
        {shortcuts.map(([type, label, icon]) => {
            const href = shop('accessories') + (type ? '?' + new URLSearchParams({ type }) : '');
            const active = type ? selected.includes(type) : !selected.length;
            return <a key={label} href={href} aria-current={active ? 'page' : undefined}>
                <span className="store-catalog-shortcut-icon"><Icon name={icon} /></span>
                <span>{label}</span>
            </a>;
        })}
    </nav>;
}

function CatalogShortcuts({ page, platform }) {
    return <nav className="store-catalog-shortcuts" aria-label="Browse by platform">
        {catalogShortcuts.filter(([, , key]) => key !== 'Handheld' || page !== 'games').map(([label, icon, platformFilter]) => {
            const href = shop(page) + (platformFilter ? '?' + new URLSearchParams({ platform: platformFilter }) : '');
            const current = platformFilter
                ? platform === platformFilter
                : !platform;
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

export default function Catalog({ page, catalog, cart }) {
    const { title, description, fields, defaultOpen } = options[page];
    const params = new URLSearchParams(window.location.search);
    const query = params.get('q')?.trim() ?? '';
    const [localSearch, setLocalSearch] = useState('');
    const [platform, setPlatform] = useState(() => {
        const value = params.get('platform');
        if (value === 'Handheld' && page === 'games') return null;
        return value;
    });
    const platformPattern = Object.hasOwn(platforms, platform) ? platforms[platform] : null;
    const emptyFilters = () => ({ min: '', max: '', ...(page === 'deals' && { discount: '0' }) });
    const [filters, setFilters] = useState(() => page === 'accessories'
        ? { ...emptyFilters(), type: params.getAll('type') }
        : emptyFilters());
    const [draft, setDraft] = useState(filters);
    const [sort, setSort] = useState(params.get('sort') === 'newest' ? 'newest' : 'featured');
    const [open, setOpen] = useState(false);
    const [resultPage, setResultPage] = useState(1);

    const products = catalog.products.filter(product => {
        if (page === 'deals' && !isAvailableDeal(product)) return false;
        if (page !== 'deals' && page !== 'catalog' && product.category !== page) return false;
        if (platform === 'Handheld' && !isHandheld(product)) return false;
        if (platform !== 'Handheld' && platformPattern && !platformPattern.test([product.name, product.brand, ...productOptions(product, 'platform')].join(' '))) return false;
        return matchesCatalogSearch(product, query);
    });
    const min = Number(filters.min);
    const max = filters.max === '' ? Infinity : Number(filters.max);
    const invalid = Number(draft.min) < 0 || (draft.max !== '' && Number(draft.min) > Number(draft.max));
    const searched = products.filter(product => matchesCatalogSearch(product, localSearch));
    const results = searched.filter(product =>
        (Number(product.price) >= min && Number(product.price) <= max) &&
        discount(product) >= Number(filters.discount ?? 0) &&
        fields.every(([key]) => !filters[key]?.length || productOptions(product, key).some(value => filters[key].includes(value))) &&
        (!filters.availability?.length || filters.availability.includes(Number(product.stock) > 0 ? 'in' : 'out'))
    );
    if (Object.hasOwn(sorts, sort)) results.sort(sorts[sort]);
    else if (query || localSearch.trim()) {
        const relevance = new Map(results.map(product => [product.id,
            catalogSearchScore(product, query) + catalogSearchScore(product, localSearch)]));
        results.sort((a, b) => relevance.get(b.id) - relevance.get(a.id)
            || Number(Number(b.stock) > 0) - Number(Number(a.stock) > 0));
    }
    const { currentPage, pageCount, visible } = paginateCards(results, resultPage);
    const productType = page === 'catalog' || page === 'deals' ? 'products' : title.toLowerCase();
    const shortcuts = page === 'accessories' ? accessoryShortcuts(catalog.products) : [];
    const selectedType = filters.type?.length === 1
        ? shortcuts.find(([type]) => type === filters.type[0])?.[1]
        : null;
    const resultTitle = query ? `Results for “${query}”` : platform === 'Handheld' ? 'Handhelds' : platformPattern ? platform + ' ' + productType : selectedType ?? (page === 'catalog' ? 'All products' : 'All ' + title);

    function change(key, value) {
        setDraft(previous => ({ ...previous, [key]: value }));
    }
    const applied = fields.flatMap(([key, label]) => (filters[key] ?? []).map(value =>
        [key, key === 'category' ? categoryLabel(value) : value, value, label]));
    for (const availability of filters.availability ?? []) {
        applied.push(['availability', availability === 'in' ? 'In stock' : 'Out of stock', availability]);
    }
    if (filters.min !== '') applied.push(['min', 'From JOD ' + filters.min]);
    if (filters.max !== '') applied.push(['max', 'Up to JOD ' + filters.max]);
    if (Number(filters.discount) > 0) applied.push(['discount', filters.discount + '% off or more']);
    const showPlatformChip = platformPattern && (page === 'deals' || page === 'accessories');
    const activeCount = applied.length + (platformPattern ? 1 : 0);
    if (showPlatformChip) applied.unshift(['shortcut', platform, undefined, 'Platform']);
    const chips = applied.filter(([key]) => key !== 'type' || !selectedType);

    function clearPlatform() {
        const url = new URL(window.location.href);
        url.searchParams.delete('platform');
        window.history.replaceState(window.history.state, '', url);
        setPlatform(null);
    }

    function updateFilters(next) {
        if (page === 'accessories') {
            const url = new URL(window.location.href);
            url.searchParams.delete('type');
            for (const type of next.type ?? []) url.searchParams.append('type', type);
            window.history.replaceState(window.history.state, '', url);
        }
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
        updateFilters(draft);
        setOpen(false);
    }

    return <>
        <section className="store-results-heading" data-category={page}>
            <div><h1>{title}</h1><p>{description}</p></div>
            {page === 'accessories'
                ? <AccessoryShortcuts shortcuts={shortcuts} selected={filters.type} />
                : page !== 'deals' && <CatalogShortcuts page={page} platform={platformPattern ? platform : null} />}
        </section>
        <CatalogStatus catalog={catalog}>
            <div className="store-catalog-layout">
                <CatalogFilters {...{ products: searched, fields, defaultOpen, selections: draft, change, reset, apply, invalid, open, setOpen }} currency="JOD" />
                <section aria-labelledby="store-catalog-heading">
                    <div className="store-catalog-toolbar">
                        <div><h2 id="store-catalog-heading">{resultTitle}</h2>
                            <p role="status">{results.length} {results.length === 1 ? 'product' : 'products'}</p></div>
                        <div className="store-catalog-actions">
                            <Button className="store-filter-trigger" variant="outline" onClick={() => setOpen(true)} aria-haspopup="dialog"><Icon name="sliders" /> Filters{activeCount > 0 && ` (${activeCount})`}</Button>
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
                    {(chips.length > 0 || activeCount > 1) && <div className="store-applied-filters" role="group" aria-label="Applied filters">
                        {chips.map(([key, label, value, group]) => <button key={key + ':' + (value ?? '')} type="button"
                            className="store-filter-chip" aria-label={`Remove ${group ? group + ': ' : ''}${label}`} onClick={() => removeFilter(key, value)}>
                            {label}<Icon name="x-lg" />
                        </button>)}
                        {activeCount > 1 && <Button variant="outline" className="store-clear-all" onClick={clearAll}>
                            <Icon name="arrow-counterclockwise" /> Clear all
                        </Button>}
                    </div>}
                    {results.length ? <ProductGrid products={visible} cart={cart} />
                        : <EmptyState title="No products found">Try another search or adjust your filters.</EmptyState>}
                    <Pagination page={currentPage} pageCount={pageCount} onPageChange={setResultPage} label="Catalog pages" />
                </section>
            </div>
        </CatalogStatus>
    </>;
}
