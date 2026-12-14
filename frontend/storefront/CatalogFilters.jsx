import NumberInput from '../components/NumberInput.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { Button, Icon } from './StoreControls.jsx';
import { categoryLabel, discount, productOptions } from './storefrontData.js';

const visibleChoices = 4;

function FilterGroup({ label, options, selected, toggle, initiallyOpen }) {
    const [showAll, setShowAll] = useState(false);
    const [search, setSearch] = useState('');
    const searchable = options.length > 8;
    const query = searchable ? search.trim().toLowerCase() : '';
    const matches = query ? options.filter(([, text]) => text.toLowerCase().includes(query)) : options;
    const collapsed = matches.filter(([value], index) => index < visibleChoices || selected.includes(value));
    const hiddenCount = matches.length - collapsed.length;
    const shown = showAll ? matches : collapsed;

    return <details className="store-filter-group" open={initiallyOpen}>
        <summary>
            <span>{label}{selected.length > 0 && <small className="store-filter-count">{selected.length} selected</small>}</span>
            <Icon name="chevron-down" />
        </summary>
        {searchable && <input type="search" className="store-filter-search"
            aria-label={'Search ' + label} placeholder={'Search ' + label.toLowerCase() + '…'}
            value={search} onChange={event => { setSearch(event.target.value); setShowAll(false); }} />}
        {!matches.length && <p role="status">No matches found.</p>}
        {shown.map(([value, text, count]) => <label className="store-filter-choice" key={value}>
            <input type="checkbox" checked={selected.includes(value)} onChange={() => toggle(value)} />
            <span>{text}</span><small>{count}</small>
        </label>)}
        {hiddenCount > 0 && <button type="button" className="store-filter-more"
            aria-expanded={showAll}
            onClick={() => setShowAll(previous => !previous)}>{showAll ? 'Show less' : '+ Show ' + hiddenCount + ' more'}</button>}
    </details>;
}

function FilterFields({ products, fields, defaultOpen, selections, change, invalid, currency, showAvailability = true, children }) {
    function toggle(key, value) {
        const current = selections[key] ?? [];
        change(key, current.includes(value) ? current.filter(option => option !== value) : [...current, value]);
    }
    function choices(label, key, options) {
        const selected = selections[key] ?? [];
        if (!selected.length && options.length < 2) return null;
        return <FilterGroup key={key} label={label} options={options}
            selected={selected} toggle={value => toggle(key, value)} initiallyOpen={defaultOpen.includes(key)} />;
    }

    // Keep all types available when switching accessory shortcuts.
    const scoped = selections.type?.length
        ? products.filter(product => selections.type.includes(product.type))
        : products;
    const showPrice = selections.min !== '' || selections.max !== '' ||
        scoped.some(product => Number(product.price) !== Number(scoped[0].price));
    const discounts = [0, 10, 25, 50].filter(value =>
        value === 0 || value === Number(selections.discount) ||
        (scoped.some(item => discount(item) >= value) && scoped.some(item => discount(item) < value)));
    const inStock = scoped.filter(product => Number(product.stock) > 0).length;

    return <>
        <div className="store-filter-title"><h2>Filters</h2>{children}</div>
        {fields.map(([key, label]) => {
            const counts = new Map();
            const items = key === 'type' ? products : scoped;
            items.forEach(product => new Set(productOptions(product, key)).forEach(value => counts.set(value, (counts.get(value) ?? 0) + 1)));
            for (const value of selections[key] ?? []) {
                if (!counts.has(value)) counts.set(value, 0);
            }
            return counts.size > 0 && choices(label, key, Array.from(counts).sort().map(([value, count]) =>
                [value, key === 'category' ? categoryLabel(value) : value, count]));
        })}
        {selections.discount !== undefined && discounts.length > 1 && <fieldset>
            <legend>Minimum discount</legend>
            <select aria-label="Minimum discount" value={selections.discount} onChange={event => change('discount', event.target.value)}>
                {discounts.map(value => <option key={value} value={value}>{value ? value + '% or more' : 'All discounts'}</option>)}
            </select>
        </fieldset>}
        {showPrice && <fieldset>
            <legend>Price range</legend>
            <div className="store-filter-price">
                {[['min', 'Min'], ['max', 'Max']].map(([key, label]) => <label key={key}>{label}
                    <NumberInput
                    type="number" min="0" step="0.001" placeholder={currency} value={selections[key]}
                    onChange={event => change(key, event.target.value)} aria-invalid={invalid || undefined} /></label>)}
            </div>
            {invalid && <p className="store-error" role="alert">Enter a non-negative minimum price that is no greater than the maximum price.</p>}
        </fieldset>}
        {showAvailability && choices('Availability', 'availability', [
            ['in', 'In stock', inStock],
            ['out', 'Out of stock', scoped.length - inStock],
        ].filter(([value, , count]) => count || selections.availability?.includes(value)))}
    </>;
}

function FilterActions({ apply, reset, invalid }) {
    return <div className="store-filter-actions">
        <Button disabled={invalid} onClick={apply}>Apply Filters</Button>
        <Button className="store-reset-filters" variant="outline" onClick={reset}>Reset</Button>
    </div>;
}

export default function CatalogFilters({ open, setOpen, apply, reset, ...fields }) {
    const dialog = useRef(null);
    const [resetKey, setResetKey] = useState(0);
    function resetFilters() {
        reset();
        setResetKey(key => key + 1);
    }
    useEffect(() => {
        if (open && !dialog.current.open) dialog.current.showModal();
        else if (!open && dialog.current.open) dialog.current.close();
    }, [open]);

    useEffect(() => {
        const desktop = window.matchMedia('(min-width: 841px)');
        function closeOnDesktop(event) { if (event.matches) setOpen(false); }
        desktop.addEventListener('change', closeOnDesktop);
        return () => desktop.removeEventListener('change', closeOnDesktop);
    }, [setOpen]);

    return <>
        <aside className="store-panel store-filter-sidebar" aria-label="Catalog filters">
            <div className="store-filter-body"><FilterFields key={resetKey} {...fields} /></div>
            <FilterActions apply={apply} reset={resetFilters} invalid={fields.invalid} />
        </aside>
        <dialog className="store-filter-drawer" aria-label="Catalog filters" ref={dialog}
            onClose={() => setOpen(false)}
            onClick={event => { if (event.target === dialog.current) setOpen(false); }}>
            <section>
                <div className="store-filter-body">
                    <FilterFields key={resetKey} {...fields}><button type="button" aria-label="Close filters" onClick={() => setOpen(false)}><Icon name="x-lg" /></button></FilterFields>
                </div>
                <FilterActions apply={apply} reset={resetFilters} invalid={fields.invalid} />
            </section>
        </dialog>
    </>;
}
