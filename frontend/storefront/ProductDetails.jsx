import ProductComparison from './ProductComparison.jsx';
import React, { useState } from 'react';
import { Button, CatalogStatus, EmptyState, Icon, Price, ProductImage, Quantity } from './StoreControls.jsx';
import { shop, productOptions } from './storefrontData.js';

function Product({ product, products, cart }) {
    const [quantity, setQuantity] = useState(1);
    const [message, setMessage] = useState('');
    const category = product.category?.replace(/^./, letter => letter.toUpperCase());
    const stock = Number(product.stock) || 0;
    const remaining = Math.max(0, stock - cart.quantityFor(product.id));
    const specs = [
        ['Brand', product.brand], ['Category', category],
        ['Platform', productOptions(product, 'platform').join(', ')],
        ['Genre', product.genre], ['Type', product.type],
    ].filter(([, value]) => value);

    return <>
        <div className="store-detail">
            <div className="store-panel store-detail-image"><ProductImage product={product} /></div>
            <div className="store-detail-main">
                {(product.brand || category) && <p className="store-eyebrow">{[product.brand, category].filter(Boolean).join(' / ')}</p>}
                <h1>{product.name}</h1>
                <Price product={product} />
                <p className="store-stock"><span aria-hidden="true">●</span> {stock > 0 ? `In stock · ${stock} available` : 'Out of stock'}</p>
                {stock > 0 && <div className="store-buy">
                    <strong>Quantity</strong>
                    <div>
                        <Quantity value={Math.min(quantity, remaining || 1)} max={remaining} onChange={setQuantity} label="quantity" />
                        <Button disabled={!remaining || cart.loading || cart.busy} onClick={async () => {
                            if (!await cart.add(product, Math.min(quantity, remaining))) return;
                            setQuantity(1);
                            setMessage('Added to your cart.');
                        }}><Icon name="cart3" /> Add to Cart</Button>
                    </div>
                    <p role="status">{remaining ? message : 'All available units are in your cart.'}</p>
                </div>}
                <ProductComparison product={product} products={products} />
            </div>
        </div>
        <div className="store-panel store-specs">
            <section><h2>Description</h2><p>{product.description || 'No description available.'}</p></section>
            {specs.length > 0 && <section><h2>Specifications</h2>
                <dl>{specs.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
            </section>}
        </div>
    </>;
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
