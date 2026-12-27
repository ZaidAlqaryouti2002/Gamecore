import React, { useEffect, useState } from 'react';
import { Button, Icon } from './StoreControls.jsx';
import { storeRequest } from './storeRequest.js';

const reviewDate = new Intl.DateTimeFormat('en-JO', { dateStyle: 'medium' });
const ratings = [1, 2, 3, 4, 5];

export default function ProductReviews({ productId }) {
    const [result, setResult] = useState(null);
    const [open, setOpen] = useState(false);
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const path = 'products/' + encodeURIComponent(productId) + '/reviews';

    useEffect(() => {
        const controller = new AbortController();
        storeRequest(path, { signal: controller.signal })
            .then(({ data }) => setResult(data))
            .catch(() => { if (!controller.signal.aborted) setError('Reviews are unavailable right now.'); });
        return () => controller.abort();
    }, [path]);

    async function submit(event) {
        event.preventDefault();
        if (busy) return;
        if (!rating || !comment.trim()) {
            setError(!rating ? 'Choose a star rating.' : 'Write a comment before submitting.');
            return;
        }

        setBusy(true);
        setError('');
        try {
            await storeRequest(path, { method: 'POST', data: { rating, comment: comment.trim() } });
            setResult(previous => ({ ...previous, status: 'submitted' }));
            setOpen(false);
        } catch (failure) {
            setError(failure.fields?.rating?.[0] || failure.fields?.comment?.[0] || failure.fields?.review?.[0] || failure.message);
        } finally {
            setBusy(false);
        }
    }

    return <section className="store-panel store-product-reviews" aria-labelledby="product-reviews-title">
        <div className="store-product-section-heading">
            <h2 id="product-reviews-title">Customer reviews</h2>
            {result?.status === 'eligible' && <Button variant="outline" aria-expanded={open} aria-controls="product-review-form"
                disabled={busy} onClick={() => { setOpen(value => !value); setError(''); }}>
                <Icon name="pencil" /> Write a review
            </Button>}
        </div>
        {!result && !error && <p role="status">Loading reviews…</p>}
        {result?.status === 'guest' && <p className="store-review-note">Sign in to review a product after your order is delivered.</p>}
        {result?.status === 'ineligible' && <p className="store-review-note">You can write a review after an order for this product is delivered.</p>}
        {result?.status === 'submitted' && <p className="store-review-note" role="status">Your review has been submitted.</p>}
        {error && <p className="store-error" role="alert">{error}</p>}
        {result?.status === 'eligible' && <form id="product-review-form" className="store-review-form" hidden={!open} onSubmit={submit} noValidate>
            <fieldset disabled={busy}>
                <legend>Your rating</legend>
                <div className="store-review-stars">
                    {ratings.map(value => <label key={value}>
                        <input className="store-sr-only" type="radio" name="rating" value={value}
                            aria-label={value === 1 ? '1 star' : value + ' stars'} checked={rating === value} onChange={() => setRating(value)} />
                        <span className={value <= rating ? 'is-selected' : undefined}><Icon name={value <= rating ? 'star-fill' : 'star'} /></span>
                    </label>)}
                </div>
            </fieldset>
            <label className="store-field">Your review
                <textarea required maxLength={1000} rows={4} value={comment} disabled={busy}
                    placeholder="What would you tell someone considering this product?" onChange={event => setComment(event.target.value)} />
            </label>
            <div className="store-review-actions">
                <Button type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit review'}</Button>
                <Button variant="outline" disabled={busy} onClick={() => { setOpen(false); setError(''); }}>Cancel</Button>
            </div>
        </form>}
        {!!result?.reviews.length && <ul className="store-review-list" aria-label="Latest published reviews">
            {result.reviews.map(review => <li key={review.id}>
                <div className="store-review-heading">
                    <strong>{review.reviewer}</strong>
                    <span className="store-product-rating"><Icon name="star-fill" /> {review.rating}/5</span>
                    {review.created_at && <time dateTime={review.created_at}>{reviewDate.format(new Date(review.created_at))}</time>}
                </div>
                {review.comment && <p dir="auto">{review.comment}</p>}
            </li>)}
        </ul>}
        {result && !result.reviews.length && <p className="store-review-note">No published reviews yet.</p>}
    </section>;
}
