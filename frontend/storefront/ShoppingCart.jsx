import React from 'react';
import { Breadcrumb, Button, CatalogStatus, EmptyState, ProductImage, Quantity } from './StoreControls.jsx';
import { money, shop } from './storefrontData.js';

export default function ShoppingCart({ catalog, cart }) {
    const rows = cart.items.map(item => ({
        ...item,
        product: catalog.products.find(product => String(product.id) === String(item.id)),
    }));
    const items = rows.filter(row => row.product && Number(row.product.stock) > 0);
    const subTotal = items.reduce((total, { product, quantity }) =>
        total + Math.min(quantity, Number(product.stock)) * Number(product.price), 0);

    return <div className="store-cart-page">
        <Breadcrumb>Shopping Cart</Breadcrumb>
        <h1>Shopping Cart</h1>
        {!cart.count ? <EmptyState title="Your cart is empty" icon="bag" action={<Button href={shop('catalog')}>Continue Shopping</Button>}>
            Browse the store to find something for your setup.
        </EmptyState> : <CatalogStatus catalog={catalog}>
            <p>{cart.count} {cart.count === 1 ? 'item' : 'items'} in your cart</p>
            <div className="store-cart-layout">
                <div className="store-cart-items">
                    {rows.map(({ id, product, quantity }) => {
                        const stock = Number(product?.stock ?? 0);
                        const current = Math.min(quantity, stock);
                        return <article className="store-panel store-cart-row" key={id}>
                            {product && <div className="store-cart-image"><ProductImage key={product.image} product={product} /></div>}
                            <div className="store-cart-name">
                                <small>{product?.brand}</small>
                                <h2>{product ? <a href={shop('product/' + encodeURIComponent(product.id))}>{product.name}</a> : 'Product unavailable'}</h2>
                                <p>{stock <= 0 ? 'Unavailable' : money(product.price) + ' each'}</p>
                                {stock > 0 && quantity > stock && <p>Only {stock} available. The total reflects current stock.</p>}
                            </div>
                            {stock > 0 && <Quantity value={current} max={stock} onChange={value => cart.updateQuantity(id, value, stock)} label={product.name + ' quantity'} />}
                            <button type="button" className="store-text-button" onClick={() => cart.updateQuantity(id, 0, stock)}
                                aria-label={'Remove ' + (product?.name ?? 'unavailable product')}>Remove</button>
                            {stock > 0 && <strong className="store-cart-line-price">{money(current * Number(product.price))}</strong>}
                        </article>;
                    })}
                </div>
                <aside className="store-panel store-cart-summary">
                    <h2>Cart summary</h2><div><strong>Total</strong><strong>{money(subTotal)}</strong></div>
                    <Button href={shop('catalog')} variant="outline">Continue Shopping</Button>
                </aside>
            </div>
        </CatalogStatus>}
    </div>;
}
