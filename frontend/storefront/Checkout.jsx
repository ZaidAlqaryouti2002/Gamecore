import React, { useState } from 'react';
import { Button, CatalogStatus, EmptyState, Icon, ProductImage } from './StoreControls.jsx';
import { money, shop } from './storefrontData.js';
import { cartRows, deliveryFee } from './cartSummary.js';

const sandboxUsd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export default function Checkout({ catalog, cart, session }) {
    const [order, setOrder] = useState(null);
    const [method, setMethod] = useState('cod');

    if (order) return <div className="store-checkout-state store-order-confirmation"><EmptyState title={'Order #GC-' + order.id + ' confirmed'}
        icon="check-circle" action={<Button href={shop('profile?section=orders')}>View My Orders</Button>}>
        Pay {money(order.total)} when your order arrives.
    </EmptyState></div>;
    if (new URLSearchParams(window.location.search).get('payment') === 'cancelled') {
        return <EmptyState title="Payment cancelled" action={<Button href={shop('profile?section=orders')}>View My Orders</Button>}>
            Your unpaid order expires automatically.
        </EmptyState>;
    }
    if (cart.loading) return <p role="status">Loading checkout…</p>;
    if (!cart.count) return <div className="store-checkout-state"><EmptyState title="Your cart is empty" action={<Button href={shop('catalog')}>Continue Shopping</Button>} /></div>;
    if (session === 'guest') return <div className="store-checkout-state"><EmptyState title="Sign in to continue"
        action={<Button href={shop('login?next=checkout')}>Sign In</Button>}>
        Your products will still be in your cart when you return.
    </EmptyState></div>;

    const { rows, subtotal, canCheckout } = cartRows(catalog.products, cart.items);

    return <div className="store-checkout">
        <a className="store-checkout-back" href={shop('cart')}><Icon name="arrow-left" /> Back to cart</a>
        <h1>Checkout</h1>
        <CatalogStatus catalog={catalog}>
            <form className="store-checkout-layout" onSubmit={event => {
                event.preventDefault();
                if (canCheckout) cart.checkout(Object.fromEntries(new FormData(event.currentTarget)), result => {
                    if (result.checkout_url) window.location.assign(result.checkout_url);
                    else setOrder(result);
                });
            }}>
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
                            <label className="store-checkout-method">
                                <input type="radio" name="payment_method" value="cod" checked={method === 'cod'}
                                    onChange={() => setMethod('cod')} />
                                <Icon name="cash-coin" />
                                <span><strong>Cash on delivery</strong><small>Pay when your order arrives.</small></span>
                            </label>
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
                    {!canCheckout && <p role="status">Update unavailable quantities in your cart to continue.</p>}
                    {cart.error && <p role="alert" className="store-error">{cart.error}</p>}
                    <Button type="submit" disabled={!canCheckout || cart.busy}>{cart.busy ? (method === 'stripe' ? 'Opening payment…' : 'Placing order…') : method === 'stripe' ? 'Continue to payment' : 'Place order'}</Button>
                </aside>
            </form>
        </CatalogStatus>
    </div>;
}
