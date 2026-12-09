import React, { useEffect, useRef } from 'react';
import { Button, Icon, Price, ProductImage } from './StoreControls.jsx';
import { categoryLinks, discount, shop } from './storefrontData.js';

export default function CartConfirmation({ cart, products }) {
    const dialog = useRef(null);
    const closeButton = useRef(null);
    const product = cart.addedProduct;

    useEffect(() => {
        const panel = dialog.current;
        if (product && !panel.open) {
            panel.showModal();
            closeButton.current.focus();
        }
    }, [product]);

    const suggestions = product ? products.filter(item => String(item.id) !== String(product.id)
        && item.stock > cart.quantityFor(item.id))
        .sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category))
        .slice(0, 3) : [];

    return <dialog ref={dialog} className="store-cart-confirmation" aria-labelledby="cart-confirmation-title"
        onClose={cart.dismissConfirmation}
        onClick={event => { if (event.target === event.currentTarget) dialog.current.close(); }}>
        <div className="store-cart-confirmation-shell">
            <header>
                <h2 id="cart-confirmation-title"><Icon name="check-circle-fill" /> Added to your cart</h2>
                <button ref={closeButton} type="button" className="store-icon-button" aria-label="Close cart confirmation"
                    onClick={() => dialog.current.close()}><Icon name="x-lg" /></button>
            </header>
            <div className="store-cart-confirmation-body">
                {product && <div className="store-cart-confirmation-item">
                    <div className="store-cart-image"><ProductImage key={product.id} product={product} /></div>
                    <div>
                        <h3><a href={shop('product/' + product.id)}>{product.name}</a></h3>
                        <p>Quantity in cart: {cart.quantityFor(product.id)}</p>
                        <Price product={product} />
                    </div>
                </div>}
                {cart.error && <p role="alert" className="store-error">{cart.error}</p>}
                {suggestions.length > 0 && <section className="store-cart-suggestions" aria-labelledby="cart-suggestions-title">
                    <h3 id="cart-suggestions-title"><Icon name="grid" /> You may also like</h3>
                    {suggestions.map(item => {
                        const [label, , icon] = categoryLinks.find(([, path]) => path === item.category) ?? ['Gaming gear', '', 'grid'];
                        const savings = Math.round(discount(item));
                        return <article key={item.id} className="store-cart-confirmation-item" data-category={item.category}>
                        <div className="store-cart-image"><ProductImage product={item} /></div>
                        <div>
                            <h4><a href={shop('product/' + item.id)}>{item.name}</a></h4>
                            <p className="store-cart-suggestion-category"><Icon name={icon} /> {label}</p>
                            <div className="store-cart-suggestion-price">
                                <Price product={item} />
                                {savings > 0 && <span className="store-cart-suggestion-discount">−{savings}%</span>}
                            </div>
                        </div>
                        <Button disabled={cart.busy} aria-label={'Add ' + item.name + ' to cart'}
                            onClick={() => { closeButton.current.focus(); cart.add(item); }}><Icon name="cart3" /></Button>
                    </article>;
                    })}
                </section>}
            </div>
            <footer>
                <Button variant="outline" onClick={() => dialog.current.close()}>Continue Shopping</Button>
                <Button href={shop('cart')}>Go to Cart</Button>
            </footer>
        </div>
    </dialog>;
}
