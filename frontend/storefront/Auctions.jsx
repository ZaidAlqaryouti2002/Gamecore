import React, { useEffect, useState } from 'react';
import { EmptyState, ProductImage } from './StoreControls.jsx';

const currency = new Intl.NumberFormat('en-JO', { style: 'currency', currency: 'JOD' });

function timeLeft(end, now) {
    const minutes = Math.ceil((Date.parse(end) - now) / 60000);
    if (minutes <= 0) return 'Ended';
    const hours = Math.floor(minutes / 60);
    if (hours >= 24) return Math.floor(hours / 24) + 'd ' + hours % 24 + 'h left';
    return (hours ? hours + 'h ' : '') + minutes % 60 + 'm left';
}

export default function Auctions() {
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

    return <>
        <header className="store-hero store-hero--category">
            <div className="store-hero-copy"><h1>Auctions</h1><p>Browse pieces currently up for auction.</p></div>
        </header>
        <div className="store-product-grid" style={{ marginBlockStart: 20 }}>
            {open?.map(auction => <article className="store-panel store-product-card" key={auction.id}>
                <div className="store-card-image"><ProductImage product={auction} /></div>
                <div className="store-card-meta">
                    <span>{auction.condition === 'used' ? 'Used' : 'New'}</span>
                    <time dateTime={auction.ends_at}>{timeLeft(auction.ends_at, now)}</time>
                </div>
                <h3>{auction.name}</h3>
                <div className="store-card-bottom">
                    <span>{auction.highest_bid == null ? 'Starting price' : 'Highest bid'}</span>
                    <strong>{currency.format(auction.highest_bid ?? auction.starting_price)}</strong>
                </div>
            </article>)}
        </div>
        {error && <p role="alert">Could not load auctions. Please reload and try again.</p>}
        {!error && !auctions && <p role="status">Loading auctions…</p>}
        {open?.length === 0 && <EmptyState title="No open auctions" />}
    </>;
}
