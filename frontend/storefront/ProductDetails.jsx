import { ProductGrid } from './ProductCard.jsx';
import ProductComparison from './ProductComparison.jsx';
import React, { useState } from 'react';
import { BackLink, Button, CatalogStatus, EmptyState, Icon, Price, ProductImage, Quantity } from './StoreControls.jsx';
import { categoryLabel, discount, shop, productOptions } from './storefrontData.js';

function Product({ product, products, cart }) {
    const [quantity, setQuantity] = useState(1);
    const [message, setMessage] = useState('');
    const category = categoryLabel(product.category);
    const categoryPath = ['gaming-devices', 'games', 'accessories'].includes(product.category) ? product.category : 'catalog';
    const platform = productOptions(product, 'platform').join(', ');
    const stock = Number(product.stock) || 0;
    const remaining = Math.max(0, stock - cart.quantityFor(product.id));
    const savings = Math.round(discount(product));
    const reviewCount = Number(product.reviewCount) || 0;
    const specs = [
        ['Brand', product.brand], ['Category', category], ['Platform', platform],
        ['Genre', product.genre], ['Type', product.type], ['Condition', product.condition],
    ].filter(([, value]) => value);
    const related = products.filter(item => item.id !== product.id && item.category === product.category
        && Number(item.stock) > 0).slice(0, 4);

    return <div className="store-product-page">
        <BackLink href={shop(categoryPath)}>Back to {categoryPath === 'catalog' ? 'Shop' : category}</BackLink>
        <div className="store-detail">
            <div className="store-panel store-detail-image">
                <ProductImage fitArtwork key={product.image} product={product} />
            </div>
            <div className="store-detail-main">
                {product.brand && <p className="store-eyebrow">{product.brand}</p>}
                <h1>{product.name}</h1>
                {(platform || product.genre || (reviewCount > 0 && product.rating != null)) && <div className="store-product-meta">
                    {platform && <span><Icon name="controller" /> {platform}</span>}
                    {product.genre && <span>{product.genre}</span>}
                    {reviewCount > 0 && product.rating != null && <span className="store-product-rating">
                        <Icon name="star-fill" /> {product.rating}/5 · {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}
                    </span>}
                </div>}
                <div className="store-panel store-product-offer">
                    <div className="store-product-offer-top">
                        <Price product={product} />
                        {savings > 0 && <span className="store-product-saving">−{savings}%</span>}
                    </div>
                    <p className={'store-product-availability' + (stock > 0 ? ' is-in-stock' : '')}>
                        <Icon name={stock > 0 ? 'check-circle' : 'dash-circle'} />
                        {stock > 0 ? 'In stock · ' + stock + ' available' : 'Out of stock'}
                    </p>
                    {stock > 0 ? <div className="store-buy">
                        <strong>Quantity</strong>
                        <div>
                            <Quantity value={Math.min(quantity, remaining || 1)} max={remaining}
                                onChange={setQuantity} label="quantity" />
                            <Button disabled={!remaining || cart.loading || cart.busy} onClick={async () => {
                                if (!await cart.add(product, Math.min(quantity, remaining))) return;
                                setQuantity(1);
                                setMessage('Added to your cart.');
                            }}><Icon name="cart3" /> Add to Cart</Button>
                            <Button variant="outline" href={shop('checkout?buy=' + encodeURIComponent(product.id))}>
                                <Icon name="credit-card" /> Pay with Stripe
                            </Button>
                        </div>
                        {(message || !remaining) && <p role="status">{remaining ? message : 'All available units are in your cart.'}</p>}
                    </div> : <Button disabled>Out of stock</Button>}
                </div>
                <div className="store-product-tools">
                    <ProductComparison product={product} products={products} />
                    {['gaming-devices', 'accessories', 'games'].includes(product.category) && <a className="store-product-help"
                        href={shop('support?product=' + encodeURIComponent(product.id) + '#setup-help')}>
                        <Icon name="headset" /> Get help
                    </a>}
                </div>
            </div>
        </div>

        <div className="store-specs">
            {product.description && <section className="store-panel">
                <h2>Description</h2><p>{product.description}</p>
            </section>}
            {specs.length > 0 && <section className="store-panel">
                <h2>Specifications</h2>
                <dl>{specs.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
            </section>}
        </div>

        {related.length > 0 && <section className="store-product-related" aria-labelledby="related-products-title">
            <div className="store-product-section-heading">
                <h2 id="related-products-title">{category ? 'More in ' + category : 'Related products'}</h2>
                <Button href={shop(categoryPath)} variant="outline">Browse {category || 'products'}</Button>
            </div>
            <ProductGrid products={related} cart={cart} />
        </section>}
    </div>;
}

export default function ProductDetails({ id, catalog, cart }) {
    const product = catalog.products.find(item => String(item.id) === id);
    return <CatalogStatus catalog={catalog}>
        {product ? <Product key={product.id} product={product} products={catalog.products} cart={cart} />
            : <EmptyState title="Product unavailable" action={<Button href={shop('catalog')}>Browse products</Button>}>
                This product is no longer in the catalog.
            </EmptyState>}
    </CatalogStatus>;
}
