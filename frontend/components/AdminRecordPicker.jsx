import React, { useEffect, useState } from 'react';
import { adminRequest } from '../adminRequest.js';

export default function AdminRecordPicker({
    label, name, endpoint, items, emptyChoice, triggerPlaceholder, detailKey, placeholder, emptyMessage, initialItem = null, defaultOpen = false, searchOnFocus = false, onSelect,
}) {
    const [item, setItem] = useState(initialItem);
    const [open, setOpen] = useState(defaultOpen);
    const [query, setQuery] = useState('');
    const [page, setPage] = useState(1);
    const [response, setResponse] = useState(null);
    const [retry, setRetry] = useState(0);
    const search = query.trim();
    const params = new URLSearchParams({ search, page });
    const request = endpoint + '?' + params;
    const result = items ? {
        data: { data: items.filter(row => row.name.toLowerCase().includes(search.toLowerCase())) },
    } : response?.request === request ? response : null;

    useEffect(() => {
        if (!open || items) return;
        const controller = new AbortController();
        const timer = window.setTimeout(() => {
            adminRequest(request, { signal: controller.signal }).then(data => {
                if (controller.signal.aborted) return;
                if (page > data.last_page) setPage(data.last_page);
                else setResponse({ request, data });
            }).catch(failure => {
                if (!controller.signal.aborted) setResponse({ request, error: failure.message });
            });
        }, search ? 200 : 0);
        return () => { window.clearTimeout(timer); controller.abort(); };
    }, [request, open, search, page, retry, items]);

    function choose(row, button) {
        setItem(row);
        setOpen(false);
        setQuery('');
        setPage(1);
        onSelect?.(row);
        const picker = button.closest('fieldset');
        requestAnimationFrame(() => picker?.querySelector('[data-picker-toggle]')?.focus());
    }

    const results = result?.data;
    const showInput = open || (searchOnFocus && !item);
    return <fieldset className={'admin-record-picker' + (triggerPlaceholder ? ' admin-record-select' : '')} data-picker-open={open || undefined}
        onBlur={event => {
            if ((searchOnFocus || items) && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
        }}>
        <legend>{label}</legend>
        <input type="hidden" name={name} value={item?.id ?? ''} />
        {triggerPlaceholder && <button type="button" data-picker-toggle className="admin-record-trigger"
            aria-label={label + ': ' + (item?.name ?? triggerPlaceholder)} aria-expanded={open} onClick={() => setOpen(!open)}>
            <span>{item?.name ?? triggerPlaceholder}</span><i className="bi bi-chevron-down" aria-hidden="true" />
        </button>}
        {!triggerPlaceholder && item && <div className="admin-record-selected">
            <div><strong>{item.name}</strong>{item[detailKey] && <small>{item[detailKey]}</small>}</div>
            <button type="button" data-picker-toggle aria-expanded={open} onClick={() => setOpen(!open)}>
                {open ? 'Close search' : 'Change'}
            </button>
        </div>}
        {!triggerPlaceholder && !item && !showInput && <button type="button" data-picker-toggle className="admin-record-trigger" aria-expanded={false}
            onClick={() => setOpen(true)}><i className="bi bi-search" aria-hidden="true" /> Choose {label.toLowerCase()}</button>}
        {showInput && <label className="management-search admin-record-search">
                <i className="bi bi-search" aria-hidden="true" />
                <input type="search" autoFocus={!searchOnFocus || Boolean(item && open)}
                    aria-label={'Search ' + label.toLowerCase()} placeholder={placeholder}
                    maxLength={100} value={query}
                    onFocus={() => { if (searchOnFocus) setOpen(true); }}
                    onClick={() => { if (searchOnFocus) setOpen(true); }}
                    onChange={event => { setQuery(event.target.value); setPage(1); setOpen(true); }}
                    onKeyDown={event => {
                        if (event.key === 'Enter') event.preventDefault();
                        if (event.key === 'Escape' && (searchOnFocus || items) && open) {
                            event.preventDefault();
                            setOpen(false);
                            event.currentTarget.closest("fieldset")?.querySelector("[data-picker-toggle]")?.focus();
                        }
                    }} />
            </label>}
        {open && <>
            {!result && <p className="admin-record-message" role="status">Searching…</p>}
            {result?.error && <div className="admin-record-message">
                <p className="management-error" role="alert">{result.error}</p>
                <button type="button" onClick={() => { setResponse(null); setRetry(value => value + 1); }}>Retry</button>
            </div>}
            {results?.data.length === 0 && <p className="admin-record-message" role="status">
                {search ? 'No matches found.' : emptyMessage}
            </p>}
            {(emptyChoice || !!results?.data.length) && <ul className="admin-record-results" aria-label={label + ' search results'}>
                {[...(emptyChoice ? [emptyChoice] : []), ...(results?.data ?? [])].map(row => <li key={row.id}>
                    <button type="button" onClick={event => choose(row, event.currentTarget)}>
                        <strong>{row.name}</strong>{row[detailKey] && <small>{row[detailKey]}</small>}
                    </button>
                </li>)}
            </ul>}
            {results?.last_page > 1 && <nav className="management-pagination admin-record-pages" aria-label={label + ' search pages'}>
                <button type="button" onClick={() => setPage(page - 1)} disabled={page <= 1}>Previous</button>
                <span>Page {page} of {results.last_page}</span>
                <button type="button" onClick={() => setPage(page + 1)} disabled={page >= results.last_page}>Next</button>
            </nav>}
        </>}
    </fieldset>;
}
