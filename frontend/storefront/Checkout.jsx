import React, { useRef, useState } from 'react';
import { Button, CatalogStatus, EmptyState, Icon, ProductImage } from './StoreControls.jsx';
import { storeRequest } from './storeRequest.js';
import { money, shop } from './storefrontData.js';
import { cartRows, deliveryFee } from './cartSummary.js';

const sandboxUsd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export default function Checkout({ catalog, cart, session }) {
    const [order, setOrder] = useState(null);
    const params = new URLSearchParams(window.location.search);
    const buy = params.get('buy');
    const direct = buy !== null;
    const [method, setMethod] = useState(direct ? 'stripe' : 'cod');
    const [directBusy, setDirectBusy] = useState(false);
    const [directError, setDirectError] = useState('');
    const pending = useRef(false);

    if (order) return <div className="store-checkout-state store-order-confirmation"><EmptyState title={'Order #GC-' + order.id + ' confirmed'}
        icon="check-circle" action={<Button href={shop('profile?section=orders')}>View My Orders</Button>}>
        Pay {money(order.total)} when your order arrives.
    </EmptyState></div>;
    if (params.get('payment') === 'cancelled') {
        return <EmptyState title="Payment cancelled" action={<Button href={shop('profile?section=orders')}>View My Orders</Button>}>
            Your unpaid order expires automatically.
        </EmptyState>;
    }
    if (session === 'loading' || (!direct && cart.loading)) return <p role="status">Loading checkout…</p>;
    if (!direct && !cart.count) return <div className="store-checkout-state"><EmptyState title="Your cart is empty" action={<Button href={shop('catalog')}>Continue Shopping</Button>} /></div>;
    if (session === 'guest') return <div className="store-checkout-state"><EmptyState title="Sign in to continue"
        action={<Button href={shop('login?' + new URLSearchParams(direct ? { next: 'checkout', buy } : { next: 'checkout' }))}>Sign In</Button>}>
        {direct ? 'Sign in to continue purchasing this product.' : 'Your products will still be in your cart when you return.'}
    </EmptyState></div>;

    const items = direct ? [{ id: buy, quantity: 1 }] : cart.items;
    const { rows, subtotal, canCheckout } = cartRows(catalog.products, items);
    const busy = direct ? directBusy : cart.busy;
    const error = direct ? directError : cart.error;

    async function submit(event) {
        event.preventDefault();
        if (!canCheckout || busy || pending.current) return;
        const values = Object.fromEntries(new FormData(event.currentTarget));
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
            const { data } = await storeRequest('checkout', {
                method: 'POST', data: { ...values, payment_method: 'stripe', buy_product: buy },
            });
            window.location.assign(data.checkout_url);
        } catch (failure) {
            setDirectError(failure.message);
            setDirectBusy(false);
            pending.current = false;
        }
    }

    return <div className="store-checkout">
        <a className="store-checkout-back" href={shop(direct ? 'product/' + encodeURIComponent(buy) : 'cart')}>
            <Icon name="arrow-left" /> {direct ? 'Back to product' : 'Back to cart'}</a>
        <h1>Checkout</h1>
        <CatalogStatus catalog={catalog}>
            <form className="store-checkout-layout" onSubmit={submit}>
                <div className="store-checkout-details">
                    <section className="store-panel store-checkout-panel" aria-labelledby="checkout-delivery">
                        <h2 id="checkout-delivery">Delivery details</h2>
                        <div className="store-checkout-fields">
                            <label className="store-field">Full name<input required name="recipient_name" maxLength={100} autoComplete="shipping name" /></label>
                            <label className="store-field">Phone number<input required name="phone" type="tel" maxLength={20} autoComplete="shipping tel" /></label>
                            <label className="store-field">City<input required name="city" maxLength={80} autoComplete="shipping address-level2" /></label>
                            <label className="store-field">Street address<input required name="shipping_address" maxLength={255} autoComplete="shipping street-address" /></label>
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
                    <ul>{rows.map(({ id, product, quantity, available }) => <li key={id}>
                        {product && <div className="store-cart-image"><ProductImage product={product} /></div>}
                        <div><strong>{product?.name ?? 'Unavailable product'}</strong><small>Qty {quantity}</small></div>
                        <strong>{available ? money(Number(product.price) * quantity) : 'Unavailable'}</strong>
                    </li>)}</ul>
                    <dl>
                        <div><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
                        <div><dt>Delivery</dt><dd>{money(deliveryFee)}</dd></div>
                        <div><dt>Total</dt><dd>{money(subtotal + deliveryFee)}</dd></div>
                        {method === 'stripe' && <div><dt>Stripe test total (USD)</dt>
                            <dd>{sandboxUsd.format(Math.round((subtotal + deliveryFee) * 141) / 100)}</dd>
                        </div>}
                    </dl>
                    {!canCheckout && <p role="status">{direct ? 'This product is currently unavailable for purchase.' : 'Update unavailable quantities in your cart to continue.'}</p>}
                    {error && <p role="alert" className="store-error">{error}</p>}
                    <Button type="submit" disabled={!canCheckout || busy}>{busy ? (method === 'stripe' ? 'Opening payment…' : 'Placing order…') : method === 'stripe' ? 'Continue to payment' : 'Place order'}</Button>
                </aside>
            </form>
        </CatalogStatus>
    </div>;
}
