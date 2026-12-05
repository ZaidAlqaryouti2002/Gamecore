import React from 'react';
import hero from './assets/home-hero.png';
import { Button, CatalogStatus, Icon } from './StoreControls.jsx';
import { ProductGrid } from './ProductCard.jsx';
import { categoryLinks, shop } from './storefrontData.js';

export function CategoryLinks() {
    return <div className="store-category-links">
        {categoryLinks.map(([label, path, icon]) => <a key={path} className="store-panel" href={shop(path)}>
            <span className="store-icon-tile"><Icon name={icon} /></span>
            <strong>{label}</strong><Icon name="arrow-right" />
        </a>)}
    </div>;
}

export default function Home({ catalog, cart }) {
    return <>
        <section className="store-hero store-hero--home">
            <img className="store-hero-image" src={hero} alt="" />
            <div className="store-hero-copy">
                <h1>What are we<br />playing next?</h1>
                <p>Shop consoles, video games, and accessories.</p>
                <Button href={shop('catalog')}>Browse the store <Icon name="arrow-right" /></Button>
            </div>
        </section>
        <section className="store-home-section" aria-labelledby="store-featured">
            <div className="store-section-title"><h2 id="store-featured">Featured products</h2>
                <a href={shop('catalog')}>View all <Icon name="arrow-right" /></a></div>
            <CatalogStatus catalog={catalog}>
                {catalog.products.length
                    ? <ProductGrid products={[...catalog.products].sort((a, b) => Boolean(b.originalPrice > b.price) - Boolean(a.originalPrice > a.price)).slice(0, 4)} cart={cart} />
                    : <p>No products available right now.</p>}
            </CatalogStatus>
        </section>
        <section className="store-home-section" aria-labelledby="store-categories">
            <h2 id="store-categories">Shop by category</h2><CategoryLinks />
        </section>
        <section className="store-platforms" aria-labelledby="store-platform-title">
            <div><h2 id="store-platform-title">Pick your platform</h2><p>Browse by the system you play on.</p></div>
            <div>{['PlayStation', 'Xbox', 'Nintendo', 'PC'].map(platform =>
                <Button key={platform} href={shop('catalog?platform=' + platform)} variant="dark">{platform} <Icon name="arrow-right" /></Button>)}</div>
        </section>
    </>;
}
