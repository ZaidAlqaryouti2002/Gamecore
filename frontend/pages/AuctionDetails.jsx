import React, { useEffect, useRef, useState } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import DateField from '../components/DateField.jsx';
import NumberInput from '../components/NumberInput.jsx';
import { adminRequest } from '../adminRequest.js';

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
const date = value => value ? dateFormat.format(new Date(value)) : '—';
const money = value => value == null ? '—' : Number(value).toFixed(2) + ' JOD';
const label = value => value ? value.charAt(0).toUpperCase() + value.slice(1) : '—';

const bidColumns = [
    { key: 'bidder', label: 'Bidder', render: bid => bid.bidder
        ? <a className="management-back" href={'/users/' + bid.bidder.id}>{bid.bidder.name}</a> : '—' },
    { key: 'amount', label: 'Bid', render: bid => money(bid.amount) },
    { key: 'created_at', label: 'Placed at', render: bid => date(bid.created_at) },
];

const actions = {
    schedule: { title: 'Reschedule auction', button: 'Save schedule', method: 'PATCH' },
    cancel: { title: 'Cancel auction?', button: 'Cancel auction', method: 'POST' },
    relist: { title: 'Relist auction', button: 'Relist auction', method: 'POST' },
};

function localDateTime(value) {
    const time = new Date(value);
    time.setMinutes(time.getMinutes() - time.getTimezoneOffset());
    return time.toISOString().slice(0, 16);
}

function AuctionAction({ action, auction, onClose, onDone }) {
    const dialog = useRef(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const config = actions[action];

    useEffect(() => { dialog.current.showModal(); }, []);

    async function submit(event) {
        event.preventDefault();
        if (busy) return;
        const data = Object.fromEntries(new FormData(event.currentTarget));
        if (action === 'schedule') {
            const timestamp = value => new Date(value).toISOString().replace('.000Z', '+00:00');
            data.starts_at = timestamp(data.starts_at);
            data.ends_at = timestamp(data.ends_at);
        }
        setBusy(true);
        setError('');
        try {
            const response = await adminRequest('auctions/' + auction.id + '/' + action, { method: config.method, data });
            onDone(response);
        } catch (failure) {
            setError(failure.message);
        } finally {
            setBusy(false);
        }
    }

    return <dialog ref={dialog} className={'management-dialog' + (action === 'cancel' ? ' management-delete' : '')}
        aria-labelledby="auction-action-title" onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
        <header className="management-dialog-header"><h2 id="auction-action-title">{config.title}</h2>
            <button type="button" aria-label="Close" disabled={busy} onClick={onClose}><i className="bi bi-x-lg" aria-hidden="true" /></button>
        </header>
        <form onSubmit={submit}>
            {action === 'schedule' && <div data-fields>
                <div className="gc-date-field"><DateField label="Starts at" name="starts_at" defaultValue={localDateTime(auction.starts_at)} required /></div>
                <div className="gc-date-field"><DateField label="Ends at" name="ends_at" defaultValue={localDateTime(auction.ends_at)} required /></div>
            </div>}
            {action === 'cancel' && <p>This auction will be cancelled and its product will be released from the auction reservation.</p>}
            {action === 'relist' && <div data-fields>
                <label>Duration (hours)<NumberInput type="number" name="hours" defaultValue={72} min={1} max={720} step={1} required /></label>
                <small className="management-fact-wide">The new auction starts immediately at {money(auction.starting_price)}.</small>
            </div>}
            {error && <p className="management-error" role="alert">{error}</p>}
            <footer>
                <button type="button" autoFocus={action === 'cancel'} disabled={busy} onClick={onClose}>Back</button>
                <button type="submit" className={action === 'cancel' ? 'management-danger' : 'management-primary'} disabled={busy}>
                    {busy ? 'Saving…' : config.button}
                </button>
            </footer>
        </form>
    </dialog>;
}

export default function AuctionDetails({ id }) {
    const [auction, setAuction] = useState(null);
    const [bids, setBids] = useState(null);
    const [page, setPage] = useState(1);
    const [revision, setRevision] = useState(0);
    const [error, setError] = useState('');
    const [bidError, setBidError] = useState('');
    const [action, setAction] = useState('');
    const [notice, setNotice] = useState('');
    const listQuery = window.location.search;
    const endpoint = 'auctions/' + encodeURIComponent(id);

    useEffect(() => {
        const controller = new AbortController();
        adminRequest(endpoint, { signal: controller.signal }).then(({ data }) => {
            setAuction(data);
            setError('');
        }).catch(failure => { if (failure.name !== 'AbortError') setError(failure.message); });
        return () => controller.abort();
    }, [endpoint, revision]);

    useEffect(() => {
        const controller = new AbortController();
        adminRequest(endpoint + '/bids?page=' + page, { signal: controller.signal }).then(data => {
            setBids(data);
            setBidError('');
        }).catch(failure => { if (failure.name !== 'AbortError') setBidError(failure.message); });
        return () => controller.abort();
    }, [endpoint, page, revision]);

    function actionDone(response) {
        if (action === 'relist') {
            window.location.assign('/auctions/' + response.data.id + listQuery);
            return;
        }
        setNotice(response.message);
        setAction('');
        setRevision(value => value + 1);
    }

    const facts = auction && [
        ['Status', label(auction.can_change_schedule ? 'scheduled' : auction.status)],
        ['Starting price', money(auction.starting_price)],
        ['Cost price', money(auction.cost_price)],
        ['Highest bid', money(auction.highest_bid)],
        ['Bids', auction.bids_count],
        ['Starts', date(auction.starts_at)],
        ['Ends', date(auction.ends_at)],
        ['Winner', auction.winner ? <a className="management-back" href={'/users/' + auction.winner.id}>{auction.winner.name}</a> : '—'],
        ['Payment', label(auction.payment_status)],
        ['Payment deadline', date(auction.payment_due_at)],
        ['Order', auction.order ? <a className="management-back" href={'/orders/' + auction.order.id}>Order #{auction.order.id}</a> : '—'],
    ];

    return <AdminLayout title={auction ? 'Auction #' + auction.id : 'Auction details'} activePage="Auctions"
        description={auction?.product.name ?? 'Schedule, bidding and payment details.'}>
        <div className="admin-auction-details">
            <section className="management-card product-details" aria-labelledby="auction-overview">
                <header className="management-dialog-header">
                    <h2 id="auction-overview">Auction details</h2>
                    <div className="admin-product-actions">
                        <a className="dashboard-tool" href={'/auctions' + listQuery}><i className="bi bi-arrow-left" aria-hidden="true" /> Back to Auctions</a>
                        {auction && <a className="dashboard-tool" href={'/products/' + auction.product.id}>View product</a>}
                        {auction && <button type="button" onClick={() => setRevision(value => value + 1)}>
                            <i className="bi bi-arrow-clockwise" aria-hidden="true" /> Refresh
                        </button>}
                        {auction?.can_change_schedule && !error && <>
                            <button type="button" className="management-primary" onClick={() => setAction('schedule')}>Reschedule</button>
                            <button type="button" className="management-danger" onClick={() => setAction('cancel')}>Cancel auction</button>
                        </>}
                        {auction?.can_relist && !error && <button type="button" className="management-primary" onClick={() => setAction('relist')}>Relist</button>}
                    </div>
                </header>
                {notice && <p role="status">{notice}</p>}
                {error ? <p className="management-error" role="alert">{error}</p> : facts
                    ? <dl className="management-facts">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
                    : <p role="status">Loading auction…</p>}
                {action && <AuctionAction action={action} auction={auction} onClose={() => setAction('')} onDone={actionDone} />}
            </section>
            {auction && !error && <section className="management-card" aria-labelledby="auction-bids">
                <h2 id="auction-bids">Bid history</h2>
                {bidError ? <p className="management-error" role="alert">{bidError}</p>
                    : !bids ? <p role="status">Loading bids…</p>
                        : bids.data.length ? <DataTable label="Bids" columns={bidColumns} rows={bids.data} /> : <p>No bids yet.</p>}
                {!bidError && bids?.last_page > 1 && <nav className="management-pagination" aria-label="Bid pages">
                    <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                    <span>Page {page} of {bids.last_page}</span>
                    <button type="button" disabled={page >= bids.last_page} onClick={() => setPage(page + 1)}>Next</button>
                </nav>}
            </section>}
        </div>
    </AdminLayout>;
}
