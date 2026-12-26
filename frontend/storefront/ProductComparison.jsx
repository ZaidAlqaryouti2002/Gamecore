import { catalogSearchScore } from './catalogSearch.js';
import React, { useEffect, useId, useRef, useState } from 'react';
import { Button, Icon, ProductImage } from './StoreControls.jsx';
import { getProducts, money, productOptions, shop } from './storefrontData.js';
import { storeRequest } from './storeRequest.js';

const fields = [
    ['Price', product => money(product.price)],
    ['Brand', product => product.brand],
    ['Platform', product => productOptions(product, 'platform').join(', ')],
    ['Condition', product => product.condition],
    ['Customer rating', product => Number(product.reviewCount) > 0 && product.rating != null
        ? `${product.rating} / 5 (${product.reviewCount} ${Number(product.reviewCount) === 1 ? 'review' : 'reviews'})`
        : 'No reviews yet'],
    ['Stock', product => Number(product.stock) > 0 ? 'In stock' : 'Out of stock'],
];

function canCompare(first, second) {
    return Boolean(first?.comparisonGroup && first.comparisonGroup === second?.comparisonGroup && first.id !== second.id);
}

function ProductPicker({ label, product, options, disabled, onSelect }) {
    const [query, setQuery] = useState('');
    const results = query.trim() ? options.map(item => ({ item, score: catalogSearchScore(item, query) }))
        .filter(match => match.score > 0).sort((a, b) => b.score - a.score) : [];

    return <div className="store-comparison-picker">
        <label className="store-field">{label}
            <input type="search" value={product?.name ?? query} disabled={disabled}
                placeholder="Search by name, brand, or platform"
                onChange={event => { setQuery(event.target.value); onSelect(''); }} />
        </label>
        {!product && query.trim() && (results.length ? <ul className="store-comparison-matches" aria-label={label + ' results'}>
            {results.slice(0, 8).map(({ item }) => <li key={item.id}>
                <button type="button" onClick={() => { setQuery(''); onSelect(String(item.id)); }}>
                    <span>{item.name}</span><span>{money(item.price)}</span>
                </button>
            </li>)}
            {results.length > 8 && <li><small>Refine your search to see more specific matches.</small></li>}
        </ul> : <p role="status">No products matched your search.</p>)}
    </div>;
}

export default function ProductComparison({ product: fixedProduct, products = [] }) {
    const dialog = useRef(null);
    const titleId = useId();
    const heading = useRef(null);
    const [catalogProducts, setCatalogProducts] = useState(null);
    const [catalogError, setCatalogError] = useState('');
    const [opened, setOpened] = useState(false);
    const [firstId, setFirstId] = useState('');
    const candidates = fixedProduct ? products : catalogProducts ?? [];
    const product = fixedProduct ?? candidates.find(item => String(item.id) === firstId);
    const request = useRef(null);
    const [showComparison, setShowComparison] = useState(false);
    const [selected, setSelected] = useState('');
    const [summary, setSummary] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const other = candidates.find(item => String(item.id) === selected);
    const comparable = candidates.filter(item => candidates.some(peer => canCompare(item, peer)));
    const firstOptions = other ? comparable.filter(item => canCompare(item, other)) : comparable;
    const secondOptions = product ? comparable.filter(item => canCompare(item, product)) : comparable;
    const validPair = canCompare(product, other);
    const showingResults = showComparison && validPair;
    const comparisonFields = product?.category === 'games'
        ? [...fields.slice(0, 3), ['Genre', item => item.genre], ...fields.slice(3)]
        : fields;

    useEffect(() => () => request.current?.abort(), []);

    useEffect(() => {
        if (!opened || fixedProduct || catalogProducts) return;
        const controller = new AbortController();
        setCatalogError('');
        getProducts(controller.signal).then(setCatalogProducts).catch(() => {
            if (!controller.signal.aborted) setCatalogError('Could not load products. Reopen comparison to try again.');
        });
        return () => controller.abort();
    }, [opened, fixedProduct, catalogProducts]);

    if (fixedProduct && !secondOptions.length) return null;

    async function compare(event) {
        event.preventDefault();
        if (!validPair || request.current) return;
        const controller = new AbortController();
        request.current = controller;
        setBusy(true);
        setError('');
        setSummary('');
        const priority = new FormData(event.currentTarget).get('priority');
        try {
            const { data } = await storeRequest('product-comparison', {
                method: 'POST',
                data: { ids: [product.id, other.id], priority },
                signal: controller.signal,
            });
            if (!controller.signal.aborted) setSummary(data.summary);
        } catch (failure) {
            if (!controller.signal.aborted) setError(failure.status === 429
                ? 'Too many comparisons. Try again in a minute.' : failure.message);
        } finally {
            if (request.current === controller) {
                request.current = null;
                setBusy(false);
            }
        }
    }

    function close() {
        setOpened(false);
        request.current?.abort();
        request.current = null;
        setBusy(false);
    }

    return <>
        <Button variant="outline" className={fixedProduct ? 'store-compare-trigger' : 'store-compare-nav-button'} aria-haspopup="dialog"
            onClick={() => { setOpened(true); dialog.current.showModal(); }}><Icon name="stars" /> Compare for me</Button>
        <dialog className="store-panel store-comparison" ref={dialog} aria-labelledby={titleId} onClose={close}>
            <header>
                <h2 id={titleId} ref={heading} tabIndex={-1}>Compare for me</h2>
                {showingResults && <Button className="store-comparison-edit" variant="outline" disabled={busy}
                    onClick={() => { setShowComparison(false); heading.current.focus(); }}>Change {fixedProduct ? 'product' : 'products'}</Button>}
                <button type="button" className="store-icon-button" aria-label="Close comparison"
                    onClick={() => dialog.current.close()}><Icon name="x-lg" /></button>
            </header>
            {catalogError && <p role="alert" className="store-error">{catalogError}</p>}
            {!fixedProduct && !catalogProducts && !catalogError && <p role="status">Loading products…</p>}
            {!fixedProduct && catalogProducts && !comparable.length && <p>No products available to compare.</p>}
            {!showingResults && <>
                <p>Choose two products of the same kind, such as two games or two headsets.</p>
                <div className="store-comparison-pickers">
                    {fixedProduct ? <div className="store-comparison-selected">
                        <strong>First product · {fixedProduct.name}</strong>
                    </div> : <ProductPicker label="First product" product={product} options={firstOptions}
                        disabled={!catalogProducts || busy} onSelect={id => {
                            setFirstId(id); setShowComparison(false); setSummary(''); setError('');
                        }} />}
                    <ProductPicker label="Second product" product={other} options={secondOptions}
                        disabled={(!fixedProduct && !catalogProducts) || busy} onSelect={id => {
                            setSelected(id); setShowComparison(false); setSummary(''); setError('');
                        }} />
                    <Button className="store-comparison-submit" disabled={!validPair || busy}
                        onClick={() => { setShowComparison(true); heading.current.focus(); }}>Compare</Button>
                </div>
            </>}
            {showingResults && <>
                <table aria-label="Product comparison">
                    <thead><tr>
                        <th scope="col">Feature</th>
                        {[product, other].map(item => <th scope="col" key={item.id}>
                            <a href={shop('product/' + encodeURIComponent(item.id))}>
                                <ProductImage product={item} />{item.name}
                            </a>
                        </th>)}
                    </tr></thead>
                    <tbody>{comparisonFields.map(([label, value]) => <tr key={label}>
                        <th scope="row">{label}</th>
                        {[product, other].map(item => <td key={item.id}>{value(item) || 'Not listed'}</td>)}
                    </tr>)}</tbody>
                </table>
                <form onSubmit={compare}>
                    <label className="store-field">What matters to you? (optional)
                        <input name="priority" maxLength={240} placeholder="e.g. Best value for playing on PS5" readOnly={busy} />
                    </label>
                    <Button type="submit" disabled={busy}>{busy ? 'Comparing…' : 'Get AI comparison'}</Button>
                </form>
                {busy && <p role="status">Comparing the products…</p>}
                {summary && <p className="store-comparison-summary" role="status">{summary}</p>}
                {error && <p className="store-error" role="alert">{error}</p>}
            </>}
        </dialog>
    </>;
}
