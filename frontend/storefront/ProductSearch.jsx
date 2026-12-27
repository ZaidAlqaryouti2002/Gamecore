import React, { useRef, useState } from 'react';
import { Icon, ProductImage } from './StoreControls.jsx';
import { catalogSearchScore } from './catalogSearch.js';
import { money, productOptions, shop } from './storefrontData.js';
import { useCatalog } from './useCatalog.js';
import './ProductSearch.css';

function Suggestions({ catalog, query }) {
    const matches = catalog.products
        .map(product => ({ product, score: catalogSearchScore(product, query) }))
        .filter(item => item.score > 0)
        .sort((a, b) => b.score - a.score);

    if (catalog.loading) return <p role="status">Searching...</p>;
    if (catalog.error) return <p role="status">Suggestions unavailable. Press Enter to search.</p>;
    if (!matches.length) return <p role="status">No products found. Try another name or platform.</p>;

    return <>
        {matches.slice(0, 5).map(({ product }) => {
            const platform = productOptions(product, 'platform').join(' · ') || product.brand;
            return <a key={product.id} href={shop('product/' + encodeURIComponent(product.id))}>
                <span className="search-art" aria-hidden="true"><ProductImage key={product.image} product={product} /></span>
                <span className="search-info">
                    <strong>{product.name}</strong>
                    <small>{[platform, product.stock > 0 ? '' : 'Out of stock'].filter(Boolean).join(' · ')}</small>
                </span>
                <strong className="search-price">{money(product.price)}</strong>
            </a>;
        })}
        <a className="search-all" href={shop('catalog') + '?' + new URLSearchParams({ q: query })}>
            View all results ({matches.length}) <Icon name="arrow-right" />
        </a>
    </>;
}

// Pages such as Profile don't load the catalog until the first search.
function LazySuggestions({ query, visible }) {
    const catalog = useCatalog(true);
    return visible ? <Suggestions catalog={catalog} query={query} /> : null;
}

export default function ProductSearch({ catalog, onSearchFocus }) {
    const input = useRef(null);
    const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get('q') || '');
    const [open, setOpen] = useState(false);
    const [started, setStarted] = useState(false);
    const visible = open && query.trim().length > 0;

    function handleKeys(event) {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Escape' && visible) {
            event.preventDefault();
            input.current.focus();
            setOpen(false);
        }
        if (!['ArrowDown', 'ArrowUp'].includes(event.key) || !query.trim()) return;
        event.preventDefault();
        setOpen(true);
        const items = [input.current, ...event.currentTarget.querySelectorAll('a')];
        const index = items.indexOf(event.target);
        const step = event.key === 'ArrowDown' ? 1 : -1;
        items[(index + step + items.length) % items.length].focus();
    }

    return <form className="store-search" role="search" action={shop('catalog')} onKeyDown={handleKeys}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
        <input ref={input} type="search" name="q" aria-label="Search products" autoComplete="off"
            placeholder="Smart search · e.g. games under 60 JOD" value={query}
            aria-controls="product-suggestions"
            onFocus={() => { onSearchFocus(); setStarted(true); setOpen(true); }}
            onClick={() => setOpen(true)}
            onChange={event => { setQuery(event.target.value); setOpen(true); }} />
        <button type="submit" aria-label="Submit product search"><Icon name="search" /></button>
        <div id="product-suggestions" className="store-search-results" hidden={!visible}
            onMouseDown={event => event.preventDefault()}>
            {catalog && visible && <Suggestions catalog={catalog} query={query.trim()} />}
            {!catalog && started && <LazySuggestions query={query.trim()} visible={visible} />}
        </div>
    </form>;
}
