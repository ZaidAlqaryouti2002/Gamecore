import React, { useEffect, useRef, useState } from 'react';
import { BackLink, Button, CatalogStatus, EmptyState, Icon, ProductImage } from './StoreControls.jsx';
import { storeRequest } from './storeRequest.js';
import { money, shop } from './storefrontData.js';
import { cartRows, deliveryFee } from './cartSummary.js';

const sandboxUsd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

const deliveryFields = [
    { name: 'recipient_name', label: 'Full name', maxLength: 100, autoComplete: 'shipping name', error: 'Enter your full name.' },
    { name: 'phone', label: 'Phone number', type: 'tel', maxLength: 20, autoComplete: 'shipping tel', error: 'Enter your phone number.' },
    { name: 'city', label: 'City', maxLength: 80, autoComplete: 'shipping address-level2', error: 'Enter your city.' },
    { name: 'shipping_address', label: 'Street address', maxLength: 255, autoComplete: 'shipping street-address', error: 'Enter your street address.' },
];

export default function Checkout({ catalog, cart, session }) {
    const [order, setOrder] = useState(null);
    const [deliveryErrors, setDeliveryErrors] = useState({});
    const params = new URLSearchParams(window.location.search);
    const buy = params.get('buy');
    const auctionId = params.get('auction');
    const auctionCheckout = auctionId !== null;
    const auctionPath = 'auctions/' + encodeURIComponent(auctionId);
    const direct = auctionCheckout || buy !== null;
    const [auction, setAuction] = useState(null);
    const [auctionError, setAuctionError] = useState('');
    const [method, setMethod] = useState(direct ? 'stripe' : 'cod');
    const [directBusy, setDirectBusy] = useState(false);
    const [directError, setDirectError] = useState('');
    const pending = useRef(false);

    useEffect(() => {
        if (!auctionCheckout || session !== 'signed-in') return;
        const controller = new AbortController();
        storeRequest(auctionPath, { signal: controller.signal }).then(({ data }) => setAuction(data))
            .catch(failure => { if (!controller.signal.aborted) setAuctionError(failure.message); });
        return () => controller.abort();
    }, [auctionCheckout, auctionPath, session]);

    if (order) return <div className="store-checkout-state store-order-confirmation"><EmptyState title={'Order #GC-' + order.id + ' confirmed'}
        icon="check-circle" action={<Button href={shop('profile?section=orders')}>View My Orders</Button>}>
        Pay {money(order.total)} when your order arrives.
    </EmptyState></div>;
    if (!auctionCheckout && params.get('payment') === 'cancelled') {
        return <EmptyState title="Payment cancelled" action={<Button href={shop('profile?section=orders')}>View My Orders</Button>}>
            Your unpaid order expires automatically.
        </EmptyState>;
    }
    if (session === 'loading' || (!direct && cart.loading)) return <p role="status">Loading checkout…</p>;
    if (!direct && !cart.count) return <div className="store-checkout-state"><EmptyState title="Your cart is empty" action={<Button href={shop('catalog')}>Continue Shopping</Button>} /></div>;
    if (session === 'guest') return <div className="store-checkout-state"><EmptyState title="Sign in to continue"
        action={<Button href={shop('login?' + new URLSearchParams(auctionCheckout ? { next: 'checkout', auction: auctionId } : direct ? { next: 'checkout', buy } : { next: 'checkout' }))}>Sign In</Button>}>
        {direct ? 'Sign in to continue purchasing this product.' : 'Your products will still be in your cart when you return.'}
    </EmptyState></div>;

    if (auctionCheckout && session !== 'signed-in') return <EmptyState title="Checkout unavailable">Try refreshing to check your session.</EmptyState>;
    if (auctionCheckout && auctionError) return <EmptyState title="Auction checkout unavailable"
        action={<Button href={shop(auctionPath)}>Back to auction</Button>}>{auctionError}</EmptyState>;
    if (auctionCheckout && !auction) return <p role="status">Loading auction checkout…</p>;
    if (auctionCheckout && auction.payment_status !== 'due') {
        const title = { paid: 'Auction paid', expired: 'Payment expired', verifying: 'Checking payment' }[auction.payment_status]
            ?? 'This auction is not available for payment';
        return <EmptyState title={title} action={<Button href={shop(auction.payment_status === 'paid'
            ? 'profile?section=orders' : auctionPath)}>{auction.payment_status === 'paid' ? 'View My Orders' : 'Back to auction'}</Button>} />;
    }

    const items = direct ? [{ id: buy, quantity: 1 }] : cart.items;
    const { rows, subtotal, canCheckout } = auctionCheckout ? {
        rows: [{ id: auction.id, product: { ...auction, price: auction.winning_amount }, quantity: 1, available: true }],
        subtotal: Number(auction.winning_amount), canCheckout: true,
    } : cartRows(catalog.products, items);
    const delivery = auctionCheckout ? Number(auction.shipping_fee) : deliveryFee;
    const CheckoutContent = auctionCheckout ? React.Fragment : CatalogStatus;
    const busy = direct ? directBusy : cart.busy;
    const error = direct ? directError : cart.error;

    async function submit(event) {
        event.preventDefault();
        if (!canCheckout || busy || pending.current) return;
        const form = event.currentTarget;
        const values = Object.fromEntries(new FormData(form));
        const missing = deliveryFields.filter(({ name }) => !values[name]?.trim());
        setDeliveryErrors(Object.fromEntries(missing.map(({ name, error }) => [name, error])));
        if (missing.length) {
            requestAnimationFrame(() => form.elements.namedItem(missing[0].name)?.focus());
            return;
        }

        if (!direct) {
            cart.checkout(values, result => {
                if (result.checkout_url) window.location.assign(result.checkout_url);
                else setOrder(result);
            });
            return;
        }

        pending.current = true;
        setDirectBusy(true);
        setDirectError('');
        try {
            const { data } = await storeRequest(auctionCheckout ? auctionPath + '/checkout' : 'checkout', {
                method: 'POST', data: auctionCheckout ? values : { ...values, payment_method: 'stripe', buy_product: buy },
            });
            window.location.assign(data.checkout_url || shop('profile?section=orders'));
        } catch (failure) {
            setDirectError(failure.message);
            setDirectBusy(false);
            pending.current = false;
        }
    }

    return <div className="store-checkout">
        <BackLink href={shop(auctionCheckout ? auctionPath : direct ? 'product/' + encodeURIComponent(buy) : 'cart')}>
            {auctionCheckout ? 'Back to auction' : direct ? 'Back to product' : 'Back to cart'}
        </BackLink>
        <h1>{auctionCheckout ? 'Auction checkout' : 'Checkout'}</h1>
        <CheckoutContent {...(auctionCheckout ? {} : { catalog })}>
            <form className="store-checkout-layout" onSubmit={submit} noValidate>
                <div className="store-checkout-details">
                    <section className="store-panel store-checkout-panel" aria-labelledby="checkout-delivery">
                        <h2 id="checkout-delivery">Delivery details</h2>
                        <div className="store-checkout-fields">
                            {deliveryFields.map(({ name, label, type, maxLength, autoComplete }) => {
                                const id = 'checkout-' + name;
                                const message = deliveryErrors[name];
                                return <div className="store-field" key={name}>
                                    <label htmlFor={id}>{label}</label>
                                    <input id={id} name={name} type={type} maxLength={maxLength} autoComplete={autoComplete} required
                                        aria-invalid={message ? true : undefined} aria-describedby={message ? id + '-error' : undefined}
                                        onChange={event => {
                                            if (message && event.target.value.trim()) {
                                                setDeliveryErrors(errors => ({ ...errors, [name]: undefined }));
                                            }
                                        }} />
                                    {message && <small className="store-error" id={id + '-error'} role="alert">{message}</small>}
                                </div>;
                            })}
                        </div>
                    </section>
                    <section className="store-panel store-checkout-panel" aria-labelledby="checkout-payment">
                        <h2 id="checkout-payment">Payment method</h2>
                        <div className="store-payment-options" role="group" aria-labelledby="checkout-payment">
                            {!direct && <label className="store-checkout-method">
                                <input type="radio" name="payment_method" value="cod" checked={method === 'cod'}
                                    onChange={() => setMethod('cod')} />
                                <Icon name="cash-coin" />
                                <span><strong>Cash on delivery</strong><small>Pay when your order arrives.</small></span>
                            </label>}
                            <label className="store-checkout-method">
                                <input type="radio" name="payment_method" value="stripe" checked={method === 'stripe'}
                                    onChange={() => setMethod('stripe')} />
                                <Icon name="credit-card" />
                                <span><strong>Credit or debit card</strong><small>Continue to Stripe to enter your card details securely.</small></span>
                            </label>
                        </div>
                    </section>
                </div>
                <aside className="store-panel store-checkout-panel store-checkout-summary" aria-labelledby="checkout-summary">
                    <h2 id="checkout-summary">Order summary</h2>
                    {auctionCheckout && <p className="store-auction-deadline">Pay by <time dateTime={auction.payment_due_at}>
                        {new Date(auction.payment_due_at).toLocaleString('en-JO', { dateStyle: 'medium', timeStyle: 'short' })}
                    </time></p>}
                    {auctionCheckout && params.get('payment') === 'cancelled' && <p role="status">Payment was not completed. You can try again before the deadline.</p>}
                    <ul>{rows.map(({ id, product, quantity, available }) => <li key={id}>
                        {product && <div className="store-cart-image"><ProductImage product={product} /></div>}
                        <div><strong>{product?.name ?? 'Unavailable product'}</strong><small>Qty {quantity}</small></div>
                        <strong>{available ? money(Number(product.price) * quantity) : 'Unavailable'}</strong>
                    </li>)}</ul>
                    <dl>
                        <div><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
                        <div><dt>Delivery</dt><dd>{money(delivery)}</dd></div>
                        <div className="store-checkout-total"><dt>Total</dt><dd>{money(subtotal + delivery)}</dd></div>
                        {method === 'stripe' && <div className="store-checkout-stripe-total"><dt>Stripe test total (USD)</dt>
                            <dd>{sandboxUsd.format(Math.round((subtotal + delivery) * 141) / 100)}</dd>
                        </div>}
                    </dl>
                    {!canCheckout && <p role="status">{direct ? 'This product is currently unavailable for purchase.' : 'Update unavailable quantities in your cart to continue.'}</p>}
                    {error && <p role="alert" className="store-error">{error}</p>}
                    <Button type="submit" disabled={!canCheckout || busy}>{busy ? (method === 'stripe' ? 'Opening payment…' : 'Placing order…') : method === 'stripe' ? 'Continue to payment' : 'Place order'}</Button>
                </aside>
            </form>
        </CheckoutContent>
    </div>;
}
