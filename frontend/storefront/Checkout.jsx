import React, { useState } from 'react';
import { Button, CatalogStatus, EmptyState, Icon, ProductImage } from './StoreControls.jsx';
import { money, shop } from './storefrontData.js';
import { cartRows, deliveryFee } from './cartSummary.js';

export default function Checkout({ catalog, cart, session }) {
    const [order, setOrder] = useState(null);

    if (order) return <div className="store-checkout-state store-order-confirmation"><EmptyState title={'Order #GC-' + order.id + ' confirmed'}
        icon="check-circle" action={<Button href={shop('profile')}>View My Orders</Button>}>
        Pay {money(order.total)} when your order arrives.
    </EmptyState></div>;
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
                if (canCheckout) cart.checkout(Object.fromEntries(new FormData(event.currentTarget)), setOrder);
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
                        <div className="store-checkout-method">
                            <span className="store-icon-tile"><Icon name="cash-coin" /></span>
                            <div><strong>Cash on delivery</strong><p>Pay when you receive your order.</p></div>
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
                    </dl>
                    {!canCheckout && <p role="status">Update unavailable quantities in your cart to continue.</p>}
                    <Button type="submit" disabled={!canCheckout || cart.busy}>{cart.busy ? 'Placing order…' : 'Place order'}</Button>
                </aside>
            </form>
        </CatalogStatus>
    </div>;
}
