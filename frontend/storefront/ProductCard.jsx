import React from 'react';
import { Button, Icon, Price, ProductImage } from './StoreControls.jsx';
import { discount, productOptions, shop } from './storefrontData.js';

// Avoid restoring pointer focus on Back while preserving keyboard navigation.
export function releasePointerFocus(event) {
    if (event.detail > 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        event.currentTarget.blur();
    }
}

export default function ProductCard({ product, cart }) {
    const percent = discount(product);
    const stock = Number(product.stock);
    const quantity = cart.quantityFor(product.id);
    const href = shop('product/' + encodeURIComponent(product.id));
    const subtitle = productOptions(product, 'platform').join(' · ') || product.brand;

    return <article className="store-panel store-product-card store-purchase-card">
        <a className="store-card-image" href={href} onClick={releasePointerFocus} aria-label={product.name}>
            <ProductImage fitArtwork key={product.image} product={product} />
            {percent >= 1 && <span className="store-discount">−{Math.round(percent)}%</span>}
        </a>
        <div className="store-card-meta">
            <span>{subtitle}</span>
            <span>{stock > 0 ? stock + ' in stock' : 'Out of stock'}</span>
        </div>
        <h3><a href={href} onClick={releasePointerFocus}>{product.name}</a></h3>
        <div className="store-card-bottom">
            <Price product={product} />
            <Button disabled={cart.loading || cart.busy || (quantity === 0 && stock <= 0)}
                aria-label={(quantity ? 'Remove from cart: ' : 'Add to cart: ') + product.name}
                onClick={() => quantity ? cart.updateQuantity(product.id, 0, stock) : cart.add(product)}>
                <Icon name={quantity ? 'cart-check' : 'cart3'} />
                {quantity ? 'In cart' : 'Add to cart'}
            </Button>
        </div>
    </article>;
}

export function ProductGrid({ products, cart }) {
    return <div className="store-product-grid">
        {products.map(product => <ProductCard key={product.id} product={product} cart={cart} />)}
    </div>;
}
