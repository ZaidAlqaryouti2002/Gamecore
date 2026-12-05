import React from 'react';
import hero from './assets/home-hero.png';
import { Breadcrumb, Button, Icon } from './StoreControls.jsx';
import { CategoryLinks } from './Home.jsx';
import { shop } from './storefrontData.js';

export function About() {
    return <>
        <section className="store-hero store-hero--home">
            <img className="store-hero-image" src={hero} alt="" />
            <div className="store-hero-copy"><p className="store-eyebrow">This is GameCore</p>
                <h1>For the love<br />of the game.</h1>
                <p>The close wins. The unexpected discoveries. The nights that turn into “one more round.”</p>
                <Button href={shop('catalog')}>Find your next pick <Icon name="arrow-right" /></Button></div>
        </section>
        <section className="store-about-story">
            <p className="store-eyebrow">Why GameCore?</p><h2>Different players. Same excitement.</h2>
            <p>Some of us follow the story. Some chase the scoreboard. Some spend as much time choosing a keyboard as choosing a game. GameCore brings those interests together through consoles, games and accessories.</p>
            <p>Browse by platform, narrow down your options, and compare prices. Whether you’re starting fresh or replacing one piece of your setup, take a look and see what clicks.</p>
        </section>
        <section className="store-home-section"><h2>What’s your next move?</h2><CategoryLinks /></section>
        <section className="store-platforms"><div><h2>See what’s on sale</h2><p>Current deals on games, consoles, and gear.</p></div>
            <Button href={shop('deals')}>Current deals <Icon name="arrow-right" /></Button></section>
    </>;
}

export function Support() {
    const sections = [
        ['contact', 'envelope', 'Contact Us', 'Contact information will be available here.'],
        ['shipping', 'box-seam', 'Shipping & Returns', 'Shipping and return details will be available here.'],
        ['faq', 'question-circle', 'FAQs', 'Find answers about browsing and managing your cart.'],
    ];
    return <>
        <Breadcrumb>Support</Breadcrumb>
        <section className="store-hero store-hero--category"><div className="store-hero-copy"><h1>Support</h1><p>Find help with GameCore.</p></div></section>
        <div className="store-support-grid">
            {sections.map(([id, icon, title, text]) => <section key={id} id={id} className="store-panel">
                <span className="store-icon-tile"><Icon name={icon} /></span><h2>{title}</h2><p>{text}</p>
            </section>)}
        </div>
        <section className="store-panel store-faq">
            <h2>Frequently asked questions</h2>
            <details open><summary>How do I find games for my platform?</summary><p>Go to <a href={shop('games')}>Games</a> and use the Platform filter to find titles for your system.</p></details>
            <details open><summary>How do I change an item in my cart?</summary><p>Open your <a href={shop('cart')}>cart</a> to change quantities or remove items.</p></details>
        </section>
    </>;
}
