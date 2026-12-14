import React from 'react';
import SupportChat from './SupportChat.jsx';
import hero from './assets/home-hero.png';
import { Button, Icon } from './StoreControls.jsx';
import { CategoryLinks } from './Home.jsx';
import { shop } from './storefrontData.js';

export function About() {
    return <>
        <section className="store-hero store-hero--home">
            <img className="store-hero-image" src={hero} alt="" />
            <div className="store-hero-copy"><p className="store-eyebrow">This is GameCore</p>
                <h1>For the love<br />of the game.</h1>
                <p>The close wins. The unexpected discoveries. The nights that turn into “one more round.”</p>
                <Button href={shop('catalog')}>Find your next pick</Button></div>
        </section>
        <section className="store-about-story">
            <p className="store-eyebrow">Why GameCore?</p><h2>Different players. Same excitement.</h2>
            <p>Some of us follow the story. Some chase the scoreboard. Some spend as much time choosing a controller as choosing a game. GameCore brings those interests together through gaming devices, games and accessories.</p>
            <p>Browse by platform, narrow down your options, and compare prices. Whether you’re starting fresh or replacing one piece of your setup, take a look and see what clicks.</p>
        </section>
        <section className="store-home-section"><h2>What’s your next move?</h2><CategoryLinks /></section>
        <section className="store-platforms"><div><h2>See what’s on sale</h2><p>Current deals on games, gaming devices, and gear.</p></div>
            <Button href={shop('deals')}>Current deals</Button></section>
    </>;
}

export function Support() {
    return <div className="store-support-page">
        <SupportChat />
        <aside className="store-support-resources" aria-label="More help">
            <section className="store-panel store-support-faq" aria-labelledby="support-faq-title">
                <h2 id="support-faq-title">Frequently asked questions</h2>
                <details>
                    <summary>How do I find games for my platform?<Icon name="chevron-down" /></summary>
                    <p>Go to <a href={shop('games')}>Games</a> and use the Platform filter to find titles for your system.</p>
                </details>
                <details>
                    <summary>How do I change an item in my cart?<Icon name="chevron-down" /></summary>
                    <p>Open your <a href={shop('cart')}>cart</a> to change quantities or remove items.</p>
                </details>
            </section>
            <section className="store-panel store-support-orders">
                <span className="store-icon-tile"><Icon name="receipt" /></span>
                <div>
                    <h2>Order history</h2>
                    <p>Check the status of your recent orders.</p>
                    <Button href={shop('profile?section=orders')} variant="outline">View my orders <Icon name="arrow-right" /></Button>
                </div>
            </section>
        </aside>
    </div>;
}
