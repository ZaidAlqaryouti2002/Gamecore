import { requestedTypes } from './requestedTypes.js';
import NumberInput from '../components/NumberInput.jsx';
import React, { useState } from 'react';
import { Button, Icon, ProductImage } from './StoreControls.jsx';
import { money, shop } from './storefrontData.js';
import { storeRequest } from './storeRequest.js';

export default function FindMyMatch({ products }) {
    const [matches, setMatches] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const recommendations = matches?.flatMap(match => {
        const product = products.find(item => String(item.id) === String(match.id));
        return product && Number(product.stock) > 0 ? [{ product, reason: match.reason }] : [];
    });

    async function submit(event) {
        event.preventDefault();
        if (busy) return;
        const data = Object.fromEntries(new FormData(event.currentTarget));
        data.types = requestedTypes(data.request);
        setBusy(true);
        setError('');
        setNotice('');
        setMatches(null);
        try {
            const { data: result, notice: explanation } = await storeRequest('product-matches', { method: 'POST', data });
            setMatches(result);
            setNotice(explanation || '');
        } catch (failure) {
            setError(failure.status === 429 ? 'Too many requests. Try again in a minute.'
                : failure.fields?.request?.[0] || failure.fields?.budget?.[0] || failure.message);
        } finally {
            setBusy(false);
        }
    }

    return <section className="section store-panel store-find-match" aria-labelledby="find-match-title">
        <div className="store-match-intro">
            <span className="store-icon-tile"><Icon name="stars" /></span>
            <h2 id="find-match-title">Find My Match</h2>
            <p>Describe what you need and get AI recommendations from GameCore’s catalog.</p>
        </div>
        <form onSubmit={submit} aria-busy={busy}>
            <label className="store-field">What are you looking for?
                <textarea name="request" required maxLength={400} rows={2}
                    placeholder="A headset for late-night gaming on my PS5" />
            </label>
            <div className="store-match-actions">
                <label className="store-field">Budget (JOD, optional)
                    <NumberInput name="budget" type="number" min="0.01" max="999999" step="0.01" />
                </label>
                <Button type="submit" disabled={busy}>{busy ? 'Finding matches…' : 'Find matches'}</Button>
            </div>
        </form>
        {busy && <p className="store-match-feedback" role="status">Checking the catalog for matches…</p>}
        {error && <p className="store-match-feedback store-error" role="alert">{error}</p>}
        {recommendations && (recommendations.length ? <ul className="store-match-results" aria-label="Recommended products">
            {recommendations.map(({ product, reason }) => <li key={product.id}>
                <a className="store-panel store-match-card" href={shop('product/' + encodeURIComponent(product.id))}>
                    <span className="store-match-image"><ProductImage product={product} /></span>
                    <div className="store-match-copy">
                        <h3>{product.name}</h3>
                        <strong>{money(product.price)}</strong>
                        <p>{reason}</p>
                    </div>
                    <Icon name="chevron-right" />
                </a>
            </li>)}
        </ul> : <p className="store-match-feedback" role="status">{notice || 'No matching products in stock. Try a different request or budget.'}</p>)}
    </section>;
}
