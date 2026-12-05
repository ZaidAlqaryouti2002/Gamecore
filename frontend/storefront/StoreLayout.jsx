import React, { useState } from 'react';
import { Button, Icon } from './StoreControls.jsx';
import { categoryLinks, shop } from './storefrontData.js';
import { submitAccountForm } from './useCustomerSession.js';

const navigation = [['Home', ''], ...categoryLinks, ['Deals', 'deals']];

function Brand() {
    return <a className="store-brand" href={shop()} aria-label="GameCore home">
        <Icon name="controller" /> <span>Game<span>Core</span></span>
    </a>;
}

function Header({ page, count, session }) {
    const [open, setOpen] = useState(false);
    return <header className="store-header">
        <div className="store-container store-header-inner">
            <button type="button" className="store-menu-toggle" aria-label={open ? 'Close navigation' : 'Open navigation'}
                aria-expanded={open} aria-controls="store-nav" onClick={() => setOpen(!open)}>
                <Icon name={open ? 'x-lg' : 'list'} />
            </button>
            <Brand />
            <nav id="store-nav" className="store-nav" data-open={open} aria-label="Main navigation"
                onKeyDown={event => {
                    if (event.key === 'Escape') {
                        setOpen(false);
                        event.currentTarget.parentElement.querySelector('.store-menu-toggle').focus();
                    }
                }}>
                {navigation.map(([label, path]) => <a key={path} href={shop(path)} aria-current={page === path ? 'page' : undefined}>{label}</a>)}
            </nav>
            <form className="store-search" role="search" action={shop('catalog')}>
                <button type="submit" aria-label="Submit product search"><Icon name="search" /></button>
                <input type="search" name="q" aria-label="Search products" placeholder="Search products..."
                    defaultValue={new URLSearchParams(window.location.search).get('q') || ''} />
            </form>
            <div className="store-header-actions">
                {session === 'signed-in'
                    ? <a href={shop('profile')}><Icon name="person" /> <span>My Account</span></a>
                    : <><a href={shop('login')}><Icon name="person" /> <span>Sign In</span></a>
                        <Button href={shop('register')} variant="outline">Sign Up</Button></>}
                <a href={shop('cart')} aria-label={`Shopping cart, ${count} items`}><Icon name="bag" /> <span className="store-cart-label">Cart</span><strong>{count}</strong></a>
            </div>
        </div>
    </header>;
}

function Footer() {
    const groups = [
        ['Shop', [...categoryLinks, ['Deals', 'deals']]],
        ['GameCore', [['About Us', 'about'], ['My Account', 'profile'], ['My Cart', 'cart']]],
        ['Support', [['Contact Us', 'support#contact'], ['Shipping & Returns', 'support#shipping'], ['FAQs', 'support#faq']]],
    ];
    return <footer className="store-footer">
        <div className="store-container">
            <div className="store-footer-grid">
                <div className="store-footer-brand"><Brand /><p>Consoles, games, and gear for your next session.</p></div>
                {groups.map(([title, links]) => <nav key={title} aria-label={title + ' footer'}>
                    <h2>{title}</h2>
                    {links.map(([label, path]) => <a key={path} href={shop(path)}>{label}</a>)}
                </nav>)}
            </div>
            <small>© {new Date().getFullYear()} GameCore. All rights reserved.</small>
        </div>
    </footer>;
}

export function SignOut() {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    async function signOut() {
        setBusy(true);
        setError('');
        try {
            await submitAccountForm('logout', new FormData());
            window.location.assign(shop('login'));
        } catch (failure) {
            setError(failure.message);
            setBusy(false);
        }
    }

    return <><Button variant="outline" disabled={busy} onClick={signOut}>Sign Out</Button>
        {error && <p className="store-error" role="alert">{error}</p>}</>;
}

export default function StoreLayout({ page, count, session, children }) {
    return <div className="gamecore-store">
        <a className="store-skip" href="#store-main">Skip to main content</a>
        <Header page={page} count={count} session={session} />
        <main id="store-main" className="store-container store-main" tabIndex={-1}>{children}</main>
        <Footer />
    </div>;
}
