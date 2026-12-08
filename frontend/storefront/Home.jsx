import consolesArt from './assets/home-category-consoles.webp';
import gamesArt from './assets/home-category-games.webp';
import accessoriesArt from './assets/home-category-accessories.webp';
import React from 'react';
import Campaign from './Campaign.jsx';
import './home.css';
import { ProductGrid } from './ProductCard.jsx';
import { CatalogStatus, Icon, Price, ProductImage } from './StoreControls.jsx';
import { categoryLinks, discount, shop } from './storefrontData.js';

export function CategoryLinks() {
    return <div className="store-category-links">
        {categoryLinks.map(([label, path, icon]) => <a key={path} className="store-panel" href={shop(path)}>
            <span className="store-icon-tile"><Icon name={icon} /></span>
            <strong>{label}</strong>
        </a>)}
    </div>;
}

const categoryArt = { consoles: consolesArt, games: gamesArt, accessories: accessoriesArt };

const platforms = [['PlayStation', 'playstation'], ['Xbox', 'xbox'], ['Nintendo', 'nintendo-switch'], ['PC', 'pc-display']];

function SectionHeading({ id, title, href, label }) {
    return <div className="section-heading"><h2 id={id}>{title}</h2>
        <a className="store-button store-button--primary" href={shop(href)}>{label}</a></div>;
}

function FeaturedProducts({ products }) {
    const deals = products.filter(product => discount(product) > 0);
    const [lead, ...rest] = deals.length ? deals : products;
    if (!lead) return <p>No products available right now.</p>;

    return <section className="section deals" aria-labelledby="store-featured">
        <SectionHeading id="store-featured" title={deals.length ? 'Featured deals' : 'Featured products.'}
            href={deals.length ? 'deals' : 'catalog'} label={deals.length ? 'View all deals' : 'Shop all'} />
        <div className={rest.length ? 'deals-grid' : undefined}>
            <article className="lead-deal">
                <ProductImage product={lead} />
                <div className="lead-copy">
                    <small>{lead.brand}</small><h3>{lead.name}</h3><Price product={lead} />
                    <p className="availability">{lead.stock > 0 ? lead.stock + ' in stock' : 'Out of stock'}</p>
                    <a className="store-button store-button--primary" href={shop('product/' + encodeURIComponent(lead.id))}>View product</a>
                </div>
            </article>
            {rest.length > 0 && <ul className="deal-list">
                {rest.slice(0, 3).map(product => <li key={product.id}>
                    <a className="product-row" href={shop('product/' + encodeURIComponent(product.id))}>
                        <ProductImage product={product} />
                        <span className="product-name"><small>{product.brand}</small><strong>{product.name}</strong></span>
                        <Price product={product} />
                    </a>
                </li>)}
            </ul>}
        </div>
    </section>;
}

function NewArrivals({ products, cart }) {
    const latest = [...products].sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 4);
    if (!latest.length) return null;

    return <section className="section" aria-labelledby="store-new-arrivals">
        <SectionHeading id="store-new-arrivals" title="New arrivals" href="catalog?sort=newest" label="View latest" />
        <ProductGrid products={latest} cart={cart} />
    </section>;
}

function ExploreGameCore() {
    return <section className="section" aria-labelledby="store-explore">
        <div className="section-heading"><h2 id="store-explore">Explore GameCore</h2></div>
        <div className="home-explore-grid">
            <a className="store-panel home-explore-card" href={shop('auctions')}>
                <span className="store-icon-tile"><Icon name="clock" /></span>
                <div><h3>Auctions</h3><p>Find used gaming gear and place your bid.</p></div>
            </a>
            <a className="store-panel home-explore-card" href={shop('support')}>
                <span className="store-icon-tile"><Icon name="headset" /></span>
                <div><h3>Shopping support</h3><p>Get help with your account or an order.</p></div>
            </a>
        </div>
    </section>;
}

export default function Home({ catalog, cart }) {
    return <div className="store-home">
        <Campaign products={catalog.products} />
        <section className="platform-section" aria-labelledby="store-platform-title">
            <h2 id="store-platform-title">Shop by<br /> platform</h2>
            <div className="platform-links">
                {platforms.map(([platform, icon]) =>
                    <a key={platform} href={shop('catalog?platform=' + encodeURIComponent(platform))}>
                        <Icon name={icon} />{platform === 'PC' ? 'PC gaming' : platform}
                    </a>)}
            </div>
        </section>
        <section className="section" aria-labelledby="store-categories">
            <SectionHeading id="store-categories" title="Shop by category" href="catalog" label="Shop all" />
            <div className="category-grid">
                {categoryLinks.map(([label, path]) => {
                    return <a key={path} className={'category category-' + path} href={shop(path)}>
                        <img src={categoryArt[path]} alt="" loading="lazy" />
                        <h3>{label}</h3>
                    </a>;
                })}
            </div>
        </section>
        <CatalogStatus catalog={catalog}>
            <FeaturedProducts products={catalog.products} />
            <NewArrivals products={catalog.products} cart={cart} />
        </CatalogStatus>
        <ExploreGameCore />
    </div>;
}
