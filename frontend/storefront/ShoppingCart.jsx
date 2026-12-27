import React from 'react';
import { Button, CatalogStatus, EmptyState, ProductImage, Quantity } from './StoreControls.jsx';
import { money, shop } from './storefrontData.js';

import { cartRows } from './cartSummary.js';

export default function ShoppingCart({ catalog, cart }) {
    const { rows, subtotal, canCheckout } = cartRows(catalog.products, cart.items);

    return <div className="store-cart-page">
        <h1>Shopping Cart</h1>
        {cart.loading ? <p role="status">Loading your cart…</p> : !cart.count ? <EmptyState title="Your cart is empty" icon="bag" action={<Button href={shop('catalog')}>Continue Shopping</Button>}>
            Browse the store to find something for your setup.
        </EmptyState> : <CatalogStatus catalog={catalog}>
            <p>{cart.count} {cart.count === 1 ? 'item' : 'items'} in your cart</p>
            <div className="store-cart-layout">
                <section className="store-cart-items" aria-labelledby="cart-items-title">
                    <h2 id="cart-items-title">Items in your cart</h2>
                    {rows.map(({ id, product, quantity, name }) => {
                        const stock = Number(product?.stock ?? 0);
                        const current = Math.min(quantity, stock);
                        return <article className="store-panel store-cart-row" key={id}>
                            {product && <div className="store-cart-image"><ProductImage key={product.image} product={product} /></div>}
                            <div className="store-cart-name">
                                <small>{product?.brand}</small>
                                <h3>{product ? <a href={shop('product/' + encodeURIComponent(product.id))}>{product.name}</a>  : (name ?? 'Unavailable item')}</h3>
                                <p>{!product ? 'No longer listed · Qty ' + quantity : stock <= 0 ? 'Out of stock' : money(product.price) + ' each'}</p>
                                {stock > 0 && quantity > stock && <p>Quantity adjusted to current availability. The total has been updated.</p>}
                            </div>
                            {stock > 0 && <Quantity value={current} max={stock} onChange={value => cart.updateQuantity(id, value, stock)} label={product.name + ' quantity'} />}
                            <button type="button" className="store-text-button" onClick={() => cart.updateQuantity(id, 0, stock)}
                                aria-label={'Remove ' + (product?.name ?? name ?? 'unavailable product')}>Remove</button>
                            {stock > 0 && <strong className="store-cart-line-price">{money(current * Number(product.price))}</strong>}
                        </article>;
                    })}
                </section>
                <aside className="store-panel store-cart-summary" aria-labelledby="cart-summary-title">
                    <h2 id="cart-summary-title">Cart summary</h2>
                    <div><strong>Subtotal</strong><strong>{money(subtotal)}</strong></div>
                    <p>Delivery is added at checkout.</p>
                    {!canCheckout && <p role="status">{rows.some(row => !row.product || Number(row.product.stock) <= 0)
                        ? 'Remove unavailable items to continue. They are excluded from the subtotal.'
                        : 'Reduce quantities to match available stock before checking out.'}</p>}
                    {canCheckout
                        ? <Button href={shop(cart.needsAccount ? 'login?next=checkout' : 'checkout')}>Proceed to Checkout</Button>
                        : <Button disabled>Proceed to Checkout</Button>}
                </aside>
            </div>
        </CatalogStatus>}
    </div>;
}
