import React from 'react';
import Campaign, { campaignArt } from './Campaign.jsx';
import './home.css';
import { CatalogStatus, Icon, Price, ProductImage } from './StoreControls.jsx';
import { categoryLinks, discount, shop } from './storefrontData.js';

export function CategoryLinks() {
    return <div className="store-category-links">
        {categoryLinks.map(([label, path, icon]) => <a key={path} className="store-panel" href={shop(path)}>
            <span className="store-icon-tile"><Icon name={icon} /></span>
            <strong>{label}</strong><Icon name="arrow-right" />
        </a>)}
    </div>;
}

const platforms = [['PlayStation', 'playstation'], ['Xbox', 'xbox'], ['Nintendo', 'nintendo-switch'], ['PC', 'pc-display']];

function SectionHeading({ id, title, href, label }) {
    return <div className="section-heading"><h2 id={id}>{title}</h2>
        <a className="text-link" href={shop(href)}>{label} <Icon name="arrow-up-right" /></a></div>;
}

function FeaturedProducts({ products }) {
    const deals = products.filter(product => discount(product) > 0);
    const [lead, ...rest] = deals.length ? deals : products;
    if (!lead) return <p>No products available right now.</p>;

    return <section className="section deals" aria-labelledby="store-featured">
        <SectionHeading id="store-featured" title={deals.length ? 'Featured deals.' : 'Featured products.'}
            href={deals.length ? 'deals' : 'catalog'} label={deals.length ? 'View all deals' : 'Shop all'} />
        <div className={rest.length ? 'deals-grid' : undefined}>
            <article className="lead-deal">
                <ProductImage product={lead} />
                <div className="lead-copy">
                    <small>{lead.brand}</small><h3>{lead.name}</h3><Price product={lead} />
                    <p className="availability">{lead.stock > 0 ? lead.stock + ' in stock' : 'Out of stock'}</p>
                    <a className="text-link" href={shop('product/' + encodeURIComponent(lead.id))}>View product <Icon name="arrow-up-right" /></a>
                </div>
            </article>
            {rest.length > 0 && <ul className="deal-list">
                {rest.slice(0, 3).map(product => <li key={product.id}>
                    <a className="product-row" href={shop('product/' + encodeURIComponent(product.id))}>
                        <ProductImage product={product} />
                        <span className="product-name"><small>{product.brand}</small><strong>{product.name}</strong></span>
                        <Price product={product} /><Icon name="arrow-up-right" />
                    </a>
                </li>)}
            </ul>}
        </div>
    </section>;
}

export default function Home({ catalog }) {
    return <div className="store-home">
        <Campaign products={catalog.products} />
        <section className="platform-section" aria-labelledby="store-platform-title">
            <h2 id="store-platform-title">Shop by<br /> platform</h2>
            <div className="platform-links">
                {platforms.map(([platform, icon]) =>
                    <a key={platform} href={shop('catalog?platform=' + encodeURIComponent(platform))}>
                        <Icon name={icon} />{platform === 'PC' ? 'PC gaming' : platform}<Icon name="arrow-up-right" />
                    </a>)}
            </div>
        </section>
        <section className="section" aria-labelledby="store-categories">
            <SectionHeading id="store-categories" title="Shop by category." href="catalog" label="Shop all" />
            <div className="category-grid">
                {categoryLinks.map(([label, path]) => {
                    const item = path === 'games' && catalog.products.find(product => product.category === path && product.image);
                    return <a key={path} className={'category category-' + path} href={shop(path)}>
                        {item ? <ProductImage product={item} /> : <img src={campaignArt[path]} alt="" loading="lazy" />}
                        <h3>{label}</h3><span className="category-arrow"><Icon name="arrow-up-right" /></span>
                    </a>;
                })}
            </div>
        </section>
        <CatalogStatus catalog={catalog}><FeaturedProducts products={catalog.products} /></CatalogStatus>
    </div>;
}
