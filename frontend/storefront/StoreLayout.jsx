import React, { useRef, useState } from 'react';
import mark from '../../backend/public/assets/gc-ligature.svg';
import { Button, Icon } from './StoreControls.jsx';
import { categoryLinks, shop } from './storefrontData.js';
import { submitAccountForm } from './useCustomerSession.js';

const navigation = [['Shop', 'catalog', 'grid'], ...categoryLinks, ['Deals', 'deals', 'tag'], ['About', 'about']];

function Brand() {
    return <a className="store-brand" href={shop()} aria-label="GameCore home">
        <img src={mark} alt="" width="44" height="28" /><span>Game<span>Core</span></span>
    </a>;
}

function NavigationLinks({ page }) {
    return navigation.map(([label, path, icon]) => <a key={path} href={shop(path)}
        aria-current={page === path ? 'page' : undefined}>{icon && <Icon name={icon} />}{label}</a>);
}

function Header({ page, count, session }) {
    const menu = useRef(null);
    const trigger = useRef(null);
    const accountPath = session === 'signed-in' ? 'profile' : 'login';
    const accountLabel = session === 'signed-in' ? 'My Account' : 'Sign In';

    return <header className="store-header">
        <div className="store-container store-header-inner">
            <button ref={trigger} type="button" className="store-icon-button store-menu-toggle" aria-label="Open navigation"
                aria-haspopup="dialog" aria-controls="store-menu" onClick={() => menu.current.showModal()}>
                <Icon name="list" />
            </button>
            <Brand />
            <form className="store-search" role="search" action={shop('catalog')}>
                <input type="search" name="q" aria-label="Search products" placeholder="Search products…"
                    defaultValue={new URLSearchParams(window.location.search).get('q') || ''} />
                <button type="submit" aria-label="Submit product search"><Icon name="search" /></button>
            </form>
            <div className="store-header-actions">
                <a className="store-icon-button store-account-link" href={shop(accountPath)} aria-label={accountLabel}><Icon name="person" /></a>
                <a className="store-icon-button store-cart-link" href={shop('cart')} aria-label={`Shopping cart, ${count} items`}>
                    <Icon name="bag" />{count > 0 && <strong key={count}>{count}</strong>}
                </a>
            </div>
        </div>
        <nav className="store-container store-nav" aria-label="Main navigation"><NavigationLinks page={page} /></nav>
        <dialog id="store-menu" className="store-menu" ref={menu} aria-labelledby="store-menu-title"
            onClose={() => trigger.current.focus()}
            onClick={event => { if (event.target === event.currentTarget) menu.current.close(); }}>
            <div className="store-menu-content">
                <div className="store-menu-heading">
                    <h2 id="store-menu-title">Browse GameCore</h2>
                    <button type="button" className="store-icon-button" aria-label="Close navigation" onClick={() => menu.current.close()}>
                        <Icon name="x-lg" />
                    </button>
                </div>
                <nav aria-label="Menu navigation">
                    <NavigationLinks page={page} />
                    <a href={shop(accountPath)}><Icon name="person" />{accountLabel}</a>
                    {session !== 'signed-in' && <a href={shop('register')}><Icon name="person-plus" />Sign Up</a>}
                </nav>
            </div>
        </dialog>
    </header>;
}

function Footer() {
    const links = [['Shop', 'catalog'], ['About', 'about'], ['Support', 'support'], ['My Account', 'profile']];
    return <footer className="store-footer">
        <div className="store-container store-footer-inner">
            <Brand />
            <nav aria-label="Store links">
                {links.map(([label, path]) => <a key={path} href={shop(path)}>{label}</a>)}
            </nav>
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
