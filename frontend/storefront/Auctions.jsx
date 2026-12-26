import { releasePointerFocus } from './ProductCard.jsx';
import NumberInput from '../components/NumberInput.jsx';
import React, { useEffect, useRef, useState } from 'react';
import ProductGallery from './ProductGallery.jsx';
import { Button, EmptyState, Icon, Pagination, ProductImage } from './StoreControls.jsx';
import { money, paginateCards, shop } from './storefrontData.js';
import { storeRequest } from './storeRequest.js';

const fullDate = new Intl.DateTimeFormat('en-JO', { dateStyle: 'medium', timeStyle: 'short' });
const emptyFilters = { min: '', max: '' };
const currentPrice = auction => Number(auction.highest_bid ?? auction.starting_price);
const conditionLabel = condition => condition === 'used' ? 'Used' : 'New';
const detailsUrl = id => 'auctions/' + encodeURIComponent(id);

function timeLeft(end, now) {
    const minutes = Math.ceil((Date.parse(end) - now) / 60000);
    if (minutes <= 0) return 'Ended';
    const hours = Math.floor(minutes / 60);
    if (hours >= 24) return Math.floor(hours / 24) + 'd ' + hours % 24 + 'h left';
    return (hours ? hours + 'h ' : '') + minutes % 60 + 'm left';
}

export default function Auctions({ id, session }) {
    return id ? <AuctionDetails key={id} id={id} session={session} /> : <AuctionList />;
}

function AuctionList() {
    const [filters, setFilters] = useState(emptyFilters);
    const [draft, setDraft] = useState(emptyFilters);
    const [sort, setSort] = useState('ending');
    const [resultPage, setResultPage] = useState(1);
    const [auctions, setAuctions] = useState(null);
    const [error, setError] = useState('');
    const [revision, setRevision] = useState(0);
    const [now, setNow] = useState(Date.now);

    useEffect(() => {
        const controller = new AbortController();
        async function refresh() {
            try {
                const response = await fetch('/api/auctions', { signal: controller.signal, cache: 'no-store' });
                if (!response.ok) throw new Error('Could not load auctions.');
                const { data } = await response.json();
                if (controller.signal.aborted) return;
                setAuctions(data);
                setError('');
            } catch (failure) {
                if (!controller.signal.aborted) setError(failure.message);
            }
        }
        refresh();
        const timer = setInterval(refresh, 15000);
        const clock = setInterval(() => setNow(Date.now()), 1000);
        return () => { controller.abort(); clearInterval(timer); clearInterval(clock); };
    }, [revision]);

    const open = auctions?.filter(auction => Date.parse(auction.ends_at) > now) ?? [];
    const invalid = draft.max !== '' && Number(draft.max) < Number(draft.min);
    const filtered = Object.values(filters).some(Boolean);
    const results = open.filter(auction => {
        const price = currentPrice(auction);
        return price >= Number(filters.min) && (filters.max === '' || price <= Number(filters.max));
    }).sort((a, b) => sort === 'ending'
        ? Date.parse(a.ends_at) - Date.parse(b.ends_at)
        : (currentPrice(a) - currentPrice(b)) * (sort === 'low' ? 1 : -1));
    const { currentPage, pageCount, visible } = paginateCards(results, resultPage);

    function reset() {
        setDraft(emptyFilters);
        setFilters(emptyFilters);
        setResultPage(1);
    }

    return <div className="store-auctions-page">
        <header className="store-results-heading store-auctions-heading">
            <div><h1>Auctions</h1><p>Bid on used gaming gear. If you win, you have 24 hours to pay.</p></div>
            <Button variant="outline" href={shop('profile?section=bids')}><Icon name="clock-history" /> My Bids</Button>
        </header>
        {error && <p className="store-error" role="alert">{error} <button type="button" className="store-text-button"
            onClick={() => setRevision(value => value + 1)}>Try again</button></p>}
        {!auctions && !error && <p role="status">Loading auctions…</p>}
        {auctions && !open.length && <EmptyState title="No open auctions" icon="clock"
            action={<Button href={shop('catalog')}>Browse products</Button>} />}
        {open.length > 0 && <section aria-label="Open auctions" className="store-auction-results">
            <div className="store-panel store-auction-toolbar">
                <form className="store-auction-filters" aria-label="Auction filters" onSubmit={event => {
                    event.preventDefault();
                    if (invalid) return;
                    setFilters(draft);
                    setResultPage(1);
                }}>
                    <fieldset>
                        <legend>Bid range (JOD)</legend>
                        <div>{['min', 'max'].map(key => <NumberInput key={key} type="number" min="0" step="0.01" value={draft[key]}
                            placeholder={key === 'min' ? 'Min' : 'Max'} aria-label={key === 'min' ? 'Minimum bid (JOD)' : 'Maximum bid (JOD)'}
                            onChange={event => setDraft({ ...draft, [key]: event.target.value })} />)}</div>
                    </fieldset>
                    <div className="store-auction-filter-actions">
                        <Button type="submit" disabled={invalid}>Apply Filters</Button>
                        {(filtered || Object.values(draft).some(Boolean)) &&
                            <Button variant="outline" onClick={reset}>Reset</Button>}
                    </div>
                </form>
                <label className="store-sort">Sort by
                    <select value={sort} onChange={event => {
                        setSort(event.target.value);
                        setResultPage(1);
                    }}>
                        <option value="ending">Ending soon</option>
                        <option value="low">Lowest bid</option>
                        <option value="high">Highest bid</option>
                    </select>
                </label>
                {invalid && <p className="store-error" role="alert">Maximum bid must be at least the minimum.</p>}
            </div>
            <p className="store-auction-count" role="status">{results.length} {results.length === 1 ? 'auction' : 'auctions'}</p>
            {visible.length ? <div className="store-product-grid">
                {visible.map(auction => <a className="store-panel store-product-card store-purchase-card store-auction-card"
                    key={auction.id} href={shop(detailsUrl(auction.id))} onClick={releasePointerFocus}>
                    <div className="store-card-image"><ProductImage product={auction} /></div>
                    <div className="store-card-meta">
                        <span>{conditionLabel(auction.condition)}</span>
                        <time className="store-auction-time" dateTime={auction.ends_at}><Icon name="clock" /> {timeLeft(auction.ends_at, now)}</time>
                    </div>
                    <h3>{auction.name}</h3>
                    <div className="store-auction-card-price">
                        <div><small>{auction.highest_bid == null ? 'Starting bid' : 'Current bid'}</small><strong>{money(currentPrice(auction))}</strong></div>
                        <span>{auction.bid_count} {auction.bid_count === 1 ? 'bid' : 'bids'}</span>
                    </div>
                </a>)}
            </div> : <EmptyState title="No matching auctions" action={<Button variant="outline" onClick={reset}>Clear filters</Button>} />}
            <Pagination page={currentPage} pageCount={pageCount} onPageChange={setResultPage} label="Auction pages" />
        </section>}
    </div>;
}

function AuctionDetails({ id, session }) {
    const [auction, setAuction] = useState(null);
    const [revision, setRevision] = useState(0);
    const [message, setMessage] = useState('');
    const [loadError, setLoadError] = useState('');
    const [bidError, setBidError] = useState('');
    const [amount, setAmount] = useState('');
    const [busy, setBusy] = useState(false);
    const [now, setNow] = useState(Date.now);
    const submitting = useRef(false);
    const path = detailsUrl(id);

    useEffect(() => {
        const controller = new AbortController();
        function refresh() {
            storeRequest(path, { signal: controller.signal }).then(({ data }) => {
                if (controller.signal.aborted) return;
                setAuction(data);
                setLoadError('');
            }).catch(failure => {
                if (controller.signal.aborted) return;
                if (failure.status === 404) clearInterval(timer);
                setLoadError(failure);
            });
        }
        const timer = setInterval(refresh, 5000);
        refresh();
        return () => { controller.abort(); clearInterval(timer); };
    }, [path, revision, session]);

    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, []);

    async function bid(event) {
        event.preventDefault();
        if (submitting.current) return;
        setMessage('');
        if (!/^\d+(?:\.\d{1,2})?$/.test(amount)) {
            setBidError(amount ? 'Enter a bid with up to two decimal places.' : 'Enter your bid amount.');
            return;
        }
        if (Number(amount) < auction.minimum_bid) {
            setBidError('Enter at least ' + money(auction.minimum_bid) + ' to place a bid.');
            return;
        }
        submitting.current = true;
        setBusy(true);
        setBidError('');
        try {
            const { message } = await storeRequest(path + '/bids', { method: 'POST', data: { amount } });
            setMessage(message);
            setAmount('');
        } catch (failure) {
            setBidError(failure.fields?.amount?.[0] ?? failure.message);
        } finally {
            setBusy(false);
            submitting.current = false;
            setRevision(value => value + 1);
        }
    }

    const ended = auction && (auction.ended || Date.parse(auction.ends_at) <= now);
    if (loadError?.status === 404) return <EmptyState title="Auction unavailable" icon="clock"
        action={<Button href={shop('auctions')}>Browse auctions</Button>}>
        This auction may not have started yet or may no longer be listed.
    </EmptyState>;
    return <div className="store-product-page store-auction-detail">
        {loadError && <p className="store-error" role="alert">{loadError.message} <button type="button" className="store-text-button"
            onClick={() => setRevision(value => value + 1)}>Try again</button></p>}
        {!auction && !loadError && <p role="status">Loading auction…</p>}
        {auction && <>
            <div className="store-detail">
                <ProductGallery key={auction.id} product={auction} />
                <section className="store-detail-main">
                    <h1>{auction.name}</h1>
                    <div className="store-product-meta">
                        <span>{conditionLabel(auction.condition)}</span>
                        {auction.platform && <span><Icon name="controller" /> {auction.platform}</span>}
                    </div>
                    <div className="store-panel store-product-offer">
                        <div className="store-auction-offer-meta">
                            <span>{auction.highest_bid == null ? 'Starting bid' : ended ? 'Winning bid' : 'Current bid'}</span>
                            <time className="store-auction-time" dateTime={auction.ends_at}><Icon name="clock" /> {ended ? 'Ended' : timeLeft(auction.ends_at, now)}</time>
                        </div>
                        <strong className="store-price">{money(currentPrice(auction))}</strong>
                        <p className="store-auction-muted">{auction.bid_count} {auction.bid_count === 1 ? 'bid' : 'bids'}</p>
                        {ended ? <AuctionOutcome auction={auction} session={session} /> : session === 'signed-in' ?
                            <form className="store-buy store-auction-bid" onSubmit={bid} noValidate>
                                <label className="store-field">Your bid (JOD)
                                    <NumberInput name="amount" required type="number" min={auction.minimum_bid} step="0.01"
                                        value={amount} onChange={event => {
                                            setAmount(event.target.value);
                                            setBidError('');
                                        }} aria-invalid={bidError ? true : undefined}
                                        aria-describedby={bidError ? 'auction-minimum auction-bid-error' : 'auction-minimum'} />
                                </label>
                                <Button type="submit" disabled={busy}>{busy ? 'Placing bid…' : 'Place bid'}</Button>
                                <p id="auction-minimum">Minimum bid: {money(auction.minimum_bid)}</p>
                                {bidError && <p id="auction-bid-error" className="store-auction-bid-error" role="alert">
                                    <Icon name="exclamation-circle" /> {bidError}
                                </p>}
                                {message && <p role="status">{message}</p>}
                            </form> : session === 'guest' ? <Button href={shop('login?next=auction&auction=' + id)}>Sign in to bid</Button> : null}
                    </div>
                </section>
            </div>
            <div className="store-specs">
                {auction.description && <section className="store-panel"><h2>Description</h2><p>{auction.description}</p></section>}
                <section className="store-panel"><h2>Auction details</h2><dl>
                    <div><dt>{ended ? 'Ended on' : 'Ends on'}</dt><dd><time dateTime={auction.ends_at}>{fullDate.format(new Date(auction.ends_at))}</time></dd></div>
                    <div><dt>Condition</dt><dd>{conditionLabel(auction.condition)}</dd></div>
                    <div><dt>Starting bid</dt><dd>{money(auction.starting_price)}</dd></div>
                </dl></section>
            </div>
        </>}
    </div>;
}

function AuctionOutcome({ auction, session }) {
    const status = auction.payment_status;
    const message = status === 'paid' ? 'Your auction payment is complete.' : status === 'expired' ? 'Your payment window has expired.'
        : status === 'verifying' ? 'The payment window has ended. We’re checking whether Stripe received your payment.'
        : status === 'due' ? 'You won this auction.' : !auction.ended ? 'Finalizing the auction…'
        : auction.has_winner ? 'This auction has a winner.' : 'This auction ended without any bids.';

    return <div className="store-buy store-auction-outcome">
        <strong>{message}</strong>
        {status === 'due' && <>
            <p>Pay by <time dateTime={auction.payment_due_at}>{fullDate.format(new Date(auction.payment_due_at))}</time></p>
            <Button href={shop('checkout?auction=' + auction.id)}><Icon name="credit-card" /> Pay for auction</Button>
        </>}
        {status === 'paid' && <Button href={shop('profile?section=orders')} variant="outline">View My Orders</Button>}
        {session === 'guest' && auction.has_winner && <Button variant="outline"
            href={shop('login?next=auction&auction=' + auction.id)}>Sign in to see your result</Button>}
    </div>;
}
