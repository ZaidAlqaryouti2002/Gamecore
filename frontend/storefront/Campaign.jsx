import React, { useEffect, useState } from 'react';
import consoles from './assets/category-consoles.webp';
import games from './assets/campaign-jason-lucia-beach.jpg';
import accessories from './assets/category-accessories.webp';
import consoleScene from './assets/campaign-console-scene.webp';
import accessoriesScene from './assets/campaign-accessories-scene.webp';
import ps5Slim from './assets/campaign-ps5-slim.webp';
import hyperx from './assets/campaign-hyperx.webp';
import { Button, Icon } from './StoreControls.jsx';
import { desktopMedia } from '../components/desktopMedia.js';
import { categoryLinks, shop } from './storefrontData.js';

export const campaignArt = { 'gaming-devices': consoles, games, accessories };

const campaignHeroArt = {
    'gaming-devices': { background: consoleScene, product: ps5Slim },
    accessories: { background: accessoriesScene, product: hyperx },
};

const campaigns = [
    { path: 'games', label: 'Games', title: 'Grand Theft', accent: 'Auto VI', description: 'Explore Vice City and the state of Leonida in Grand Theft Auto VI.', product: 'Grand Theft Auto VI' },
    { path: 'gaming-devices', label: 'Gaming Devices', title: 'Next stop,', accent: 'game on.', description: 'Find your next home console or handheld.', product: 'PlayStation 5 Slim', productLabel: 'PS5 Slim' },
    { path: 'accessories', label: 'Accessories', title: 'Lock in', accent: 'your setup.', description: 'Find the headsets, controllers and cases that make it yours.', product: 'Wireless Gaming Headset' },
];

const rotationDelay = 8000;
const rotationMedia = desktopMedia + ' and (prefers-reduced-motion: no-preference)';

export default function Campaign({ products }) {
    const [active, setActive] = useState(0);
    const [canRotate, setCanRotate] = useState(() => window.matchMedia(rotationMedia).matches);
    const [hovered, setHovered] = useState(false);
    const [keyboardFocused, setKeyboardFocused] = useState(false);
    const rotating = canRotate && !hovered && !keyboardFocused;

    useEffect(() => {
        const media = window.matchMedia(rotationMedia);
        const update = () => {
            setCanRotate(media.matches);
            if (!media.matches) setHovered(false);
        };
        media.addEventListener('change', update);
        update();
        return () => media.removeEventListener('change', update);
    }, []);

    useEffect(() => {
        if (!rotating) return;
        const timer = window.setTimeout(() => setActive((active + 1) % campaigns.length), rotationDelay);
        return () => window.clearTimeout(timer);
    }, [active, rotating]);

    function step(direction) {
        setActive(previous => (previous + direction + campaigns.length) % campaigns.length);
    }

    function onKeyDown(event) {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const direction = event.key === 'ArrowLeft' ? -1 : 1;
        if (event.target.closest('.slide')) {
            event.currentTarget.querySelector(direction === -1 ? '.campaign-previous' : '.campaign-next').focus();
        }
        step(direction);
    }

    return <section className="campaign" aria-label="Shop by campaign" aria-roledescription="carousel"
        onKeyDown={onKeyDown}
        onPointerEnter={event => { if (canRotate && event.pointerType === 'mouse') setHovered(true); }}
        onPointerLeave={event => { if (event.pointerType === 'mouse') setHovered(false); }}
        onFocus={event => setKeyboardFocused(event.target.matches(':focus-visible'))}
        onBlur={() => setKeyboardFocused(false)}>
        <div className="slides">
            {campaigns.map(({ path, label, title, accent, description, product, productLabel = product }, index) => {
                const featured = products.find(item => item.category === path && item.name === product);
                const productHref = featured && shop('product/' + encodeURIComponent(featured.id));
                const visible = active === index;
                const heroArt = campaignHeroArt[path];
                const icon = categoryLinks.find(([, slug]) => slug === path)?.[2];
                return <article key={path} className={'slide slide-' + path} aria-roledescription="slide"
                    aria-label={`${index + 1} of ${campaigns.length}: ${label}`} aria-hidden={!visible || undefined} inert={!visible}>
                    <div className="slide-visual">
                        <img className="slide-image" src={heroArt?.background ?? campaignArt[path]} alt="" fetchPriority={index === 0 ? 'high' : undefined} />
                        {productHref ? (
                            <a className="slide-product-art slide-product-target" href={productHref} aria-label={'View ' + productLabel}>
                                {heroArt && <img src={heroArt.product} alt="" />}
                            </a>
                        ) : heroArt && <img className="slide-product-art" src={heroArt.product} alt="" />}
                    </div>
                    <div className="slide-content">
                        <p className="slide-label"><span /> {label}</p>
                        <h1>{title}<br /><em>{accent}</em></h1>
                        <p className="slide-description">{description}</p>
                        <Button href={shop(path)}>
                            {icon && <Icon name={icon} />}
                            Shop {label.toLowerCase()}
                        </Button>
                        {productHref && <div className="campaign-product-action">
                            <a className="campaign-product-link" href={productHref}>
                                View {productLabel}
                            </a>
                        </div>}
                    </div>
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
            <span className="store-sr-only" role="status" aria-live={rotating ? 'off' : 'polite'}>
                {campaigns[active].label}, {active + 1} of {campaigns.length}
            </span>
        </div>
    </section>;
}
