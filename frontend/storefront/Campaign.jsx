import React, { useState } from 'react';
import consoles from './assets/campaign-consoles.png';
import games from './assets/campaign-jason-lucia.jpg';
import accessories from './assets/campaign-accessories.png';
import { Button, Icon, ProductImage } from './StoreControls.jsx';
import { shop } from './storefrontData.js';

export const campaignArt = { consoles, games, accessories };

const campaigns = [
    { path: 'consoles', label: 'Consoles', title: 'Next stop,', accent: 'game on.', description: 'Find your next console across PlayStation, Xbox and Nintendo.', product: 'PlayStation 5 Slim' },
    { path: 'games', label: 'Games', title: 'Grand Theft', accent: 'Auto VI', description: 'Explore Vice City and the state of Leonida in Grand Theft Auto VI.', product: 'Grand Theft Auto VI' },
    { path: 'accessories', label: 'Accessories', title: 'Lock in', accent: 'your setup.', description: 'Find the headsets, keyboards and gear that make it yours.', product: 'Wireless Gaming Headset' },
];

export default function Campaign({ products }) {
    const [active, setActive] = useState(0);
    const step = direction => setActive(previous => (previous + direction + campaigns.length) % campaigns.length);

    function onKeyDown(event) {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const direction = event.key === 'ArrowLeft' ? -1 : 1;
        if (event.target.closest('.slide')) {
            event.currentTarget.querySelector(direction === -1 ? '.campaign-previous' : '.campaign-next').focus();
        }
        step(direction);
    }

    return <section className="campaign" aria-label="Shop by campaign" aria-roledescription="carousel" onKeyDown={onKeyDown}>
        <div className="slides">
            {campaigns.map(({ path, label, title, accent, description, product }, index) => {
                const featured = products.find(item => item.category === path && item.name === product);
                const visible = active === index;
                return <article key={path} className={'slide slide-' + path} aria-roledescription="slide"
                    aria-label={`${index + 1} of ${campaigns.length}: ${label}`} aria-hidden={!visible || undefined} inert={!visible}>
                    <div className="slide-visual">
                        <img className="slide-image" src={campaignArt[path]} alt="" fetchPriority={index === 0 ? 'high' : undefined} />
                    </div>
                    <div className="slide-content">
                        <p className="slide-label"><span /> {label}</p>
                        <h1>{title}<br /><em>{accent}</em></h1>
                        <p className="slide-description">{description}</p>
                        <Button href={shop(path)}>Shop {path} <Icon name="arrow-right" /></Button>
                    </div>
                    {featured && <a className="campaign-product" href={shop('product/' + encodeURIComponent(featured.id))}>
                        <ProductImage product={featured} /><span>{featured.name}</span><Icon name="arrow-right" />
                    </a>}
                </article>;
            })}
        </div>
        <div className="campaign-controls">
            <button type="button" className="store-icon-button campaign-previous" aria-label="Previous campaign" onClick={() => step(-1)}><Icon name="arrow-left" /></button>
            <button type="button" className="store-icon-button campaign-next" aria-label="Next campaign" onClick={() => step(1)}><Icon name="arrow-right" /></button>
            <div className="campaign-dots" role="group" aria-label="Choose campaign">
                {campaigns.map(({ path, label }, index) => (
                    <button key={path} type="button" aria-label={'Show ' + label}
                        aria-current={active === index ? 'true' : undefined}
                        onClick={() => setActive(index)} />
                ))}
            </div>
            <span className="store-sr-only" role="status">{campaigns[active].label}, {active + 1} of {campaigns.length}</span>
        </div>
    </section>;
}
