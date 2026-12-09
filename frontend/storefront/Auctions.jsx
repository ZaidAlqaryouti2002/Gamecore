import React, { useEffect, useState } from 'react';
import { Button, EmptyState, ProductImage } from './StoreControls.jsx';

import { shop } from './storefrontData.js';
import { storeRequest } from './storeRequest.js';

const currency = new Intl.NumberFormat('en-JO', { style: 'currency', currency: 'JOD' });

function timeLeft(end, now) {
    const minutes = Math.ceil((Date.parse(end) - now) / 60000);
    if (minutes <= 0) return 'Ended';
    const hours = Math.floor(minutes / 60);
    if (hours >= 24) return Math.floor(hours / 24) + 'd ' + hours % 24 + 'h left';
    return (hours ? hours + 'h ' : '') + minutes % 60 + 'm left';
}

export default function Auctions({ id, session }) {
    return id ? <AuctionDetails id={id} session={session} /> : <AuctionList />;
}

const emptyFilters = { min: '', max: '', condition: '' };

function AuctionList() {
    const [filters, setFilters] = useState(emptyFilters);
    const [draft, setDraft] = useState(emptyFilters);
    const [sort, setSort] = useState('ending');
    const [auctions, setAuctions] = useState(null);
    const [error, setError] = useState(false);
    const [now, setNow] = useState(Date.now);

    useEffect(() => {
        const controller = new AbortController();
        fetch('/api/auctions', { signal: controller.signal })
            .then(response => {
                if (!response.ok) throw new Error('Could not load auctions.');
                return response.json();
            })
            .then(({ data }) => setAuctions(data))
            .catch(error => { if (error.name !== 'AbortError') setError(true); });
        const timer = setInterval(() => setNow(Date.now()), 15000);
        return () => {
            controller.abort();
            clearInterval(timer);
        };
    }, []);

    const open = auctions?.filter(auction => Date.parse(auction.ends_at) > now);

    const filterProducts = (open ?? []).map(auction => ({
        ...auction, condition: auction.condition === 'used' ? 'Used' : 'New',
    }));
    const min = Number(draft.min);
    const max = draft.max === '' ? Infinity : Number(draft.max);
    const invalid = min < 0 || max < min;
    const visible = filterProducts.filter(auction => {
        const price = Number(auction.highest_bid ?? auction.starting_price);
        return price >= Number(filters.min) && (filters.max === '' || price <= Number(filters.max))
            && (!filters.condition.length || filters.condition === auction.condition);
    });
    visible.sort((a, b) => sort === 'ending'
        ? Date.parse(a.ends_at) - Date.parse(b.ends_at)
        : (Number(a.highest_bid ?? a.starting_price) - Number(b.highest_bid ?? b.starting_price)) * (sort === 'low' ? 1 : -1));

    return <>
        <header className="store-results-heading">
            <div><h1>Auctions</h1><p>Browse pieces currently up for auction.</p></div>
        </header>
        {open?.length > 0 && <div className="store-auction-results">
            <section aria-label="Auction results">
                <div className="store-auction-toolbar">
                    <form className="store-auction-filters" aria-label="Auction filters" onSubmit={event => {
                        event.preventDefault();
                        if (!invalid) setFilters(draft);
                    }}>
                        <label>Condition
                            <select value={draft.condition} onChange={event => setDraft({ ...draft, condition: event.target.value })}>
                                <option value="">All conditions</option>
                                <option value="New">New</option>
                                <option value="Used">Used</option>
                            </select>
                        </label>
                        {['min', 'max'].map(key => <label key={key}>{key === 'min' ? 'Min (JOD)' : 'Max (JOD)'}
                            <input type="number" min="0" step="0.001" value={draft[key]}
                                onChange={event => setDraft({ ...draft, [key]: event.target.value })} />
                        </label>)}
                        <Button type="submit" disabled={invalid}>Apply</Button>
                        <Button variant="outline" onClick={() => { setDraft(emptyFilters); setFilters(emptyFilters); }}>Reset</Button>
                    </form>
                    <label className="store-sort">Sort by
                        <select value={sort} onChange={event => setSort(event.target.value)}>
                            <option value="ending">Ending soon</option>
                            <option value="low">Price: Low to High</option>
                            <option value="high">Price: High to Low</option>
                        </select>
                    </label>
                </div>
                {invalid && <p className="store-error" role="alert">Enter a valid range with the minimum at or below the maximum.</p>}
                <p className="store-auction-count" role="status">{visible.length} {visible.length === 1 ? 'auction' : 'auctions'}</p>
                <div className="store-product-grid">
            {visible.map(auction => <article className="store-panel store-product-card" key={auction.id}>
                <div className="store-card-image"><ProductImage product={auction} /></div>
                <div className="store-card-meta">
                    <span>{auction.condition}</span>
                    <time dateTime={auction.ends_at}>{timeLeft(auction.ends_at, now)}</time>
                </div>
                <h3><a href={shop("auctions/" + auction.id)}>{auction.name}</a></h3>
                <div className="store-card-bottom">
                    <span>{auction.highest_bid == null ? 'Starting price' : 'Highest bid'}</span>
                    <strong>{currency.format(auction.highest_bid ?? auction.starting_price)}</strong>
                </div>
            </article>)}
                </div>
                {visible.length === 0 && <EmptyState title="No matching auctions">Try adjusting your filters.</EmptyState>}
            </section>
        </div>}
        {error && <p role="alert">Could not load auctions. Please reload and try again.</p>}
        {!error && !auctions && <p role="status">Loading auctions…</p>}
        {open?.length === 0 && <EmptyState title="No open auctions" />}
    </>;
}

function AuctionDetails({ id, session }) {
    const [auction, setAuction] = useState(null);
    const [revision, setRevision] = useState(0);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const path = 'auctions/' + encodeURIComponent(id);

    useEffect(() => {
        const controller = new AbortController();
        function refresh() {
            storeRequest(path, { signal: controller.signal }).then(({ data }) => setAuction(data))
                .catch(failure => { if (!controller.signal.aborted) setError(failure.message); });
        }
        refresh();
        const timer = setInterval(refresh, 15000);
        return () => { controller.abort(); clearInterval(timer); };
    }, [path, revision]);

    async function bid(event) {
        event.preventDefault();
        const amount = new FormData(event.currentTarget).get('amount');
        setBusy(true);
        setError('');
        setMessage('');
        try {
            const { message } = await storeRequest(path + '/bids', { method: 'POST', data: { amount } });
            setMessage(message);
        } catch (failure) {
            setError(failure.message);
        } finally {
            setBusy(false);
            setRevision(value => value + 1);
        }
    }

    return <>
        <Button variant="outline" href={shop('auctions')}>Back to Auctions</Button>
        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
        {auction ? <div className="store-detail">
            <div className="store-panel store-detail-image"><ProductImage product={auction} /></div>
            <section className="store-detail-main">
                <h1>{auction.name}</h1>
                <p>{auction.description}</p>
                <p>{auction.condition === 'used' ? 'Used' : 'New'} · {auction.ended ? 'Ended' : timeLeft(auction.ends_at, Date.now())}</p>
                <p>{auction.highest_bid == null ? 'Starting price' : 'Highest bid'} · {currency.format(auction.highest_bid ?? auction.starting_price)}</p>
                {auction.ended ? <p>{auction.you_won ? 'You won this auction.' : auction.winner ? 'Winner: ' + auction.winner : 'No winning bid.'}</p>
                    : session === 'signed-in' ? <form className="store-buy" onSubmit={bid}>
                        <label className="store-field">Your bid (JOD)
                            <input name="amount" required type="number" min={auction.minimum_bid} step="0.01" />
                        </label>
                        <p>Minimum bid: {currency.format(auction.minimum_bid)}</p>
                        <Button type="submit" disabled={busy}>Place bid</Button>
                    </form> : session === 'guest' ? <Button href={shop('login')}>Sign in to bid</Button> : null}
            </section>
        </div> : !error && <p role="status">Loading auction…</p>}
    </>;
}
