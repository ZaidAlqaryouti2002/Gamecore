import Assistant from './Assistant.jsx';
import ProductComparison from './ProductComparison.jsx';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BackLink, Button, Icon } from './StoreControls.jsx';
import { accessoryTypes, categoryLinks, shop } from './storefrontData.js';
import { submitAccountForm } from './useCustomerSession.js';
import { desktopMedia } from '../components/desktopMedia.js';

const navigation = [['Shop', 'catalog', 'grid'], ...categoryLinks, ['Deals', 'deals', 'tag'], ['Auctions', 'auctions', 'clock']];

function Brand() {
    return <a className="store-brand" href={shop()} aria-label="GameCore home">
        <span className="store-brand-mark" aria-hidden="true" /><span>Game<span>Core</span></span>
    </a>;
}

const categoryMenus = {
    'gaming-devices': [['PlayStation', 'platform', 'PlayStation', 'playstation'], ['Xbox', 'platform', 'Xbox', 'xbox'], ['Nintendo', 'platform', 'Nintendo', 'nintendo-switch'], ['Handheld', 'platform', 'Handheld', 'tablet-landscape']],
    games: [['PlayStation games', 'platform', 'PlayStation', 'playstation'], ['Xbox games', 'platform', 'Xbox', 'xbox'], ['Nintendo games', 'platform', 'Nintendo', 'nintendo-switch']],
    accessories: accessoryTypes.map(([type, label, icon]) => [label, 'type', type, icon]),
};

function MobileNavigation({ page, closeMenu }) {
    return <nav className="store-mobile-nav" aria-label="Main navigation" onClick={event => {
        if (event.target.closest('a[href]')) closeMenu();
    }}>
        {navigation.map(([label, path, icon]) => {
            const entries = categoryMenus[path];
            const current = page === path ? 'page' : undefined;
            return entries ? <details key={path} name="store-mobile-category">
                <summary data-current={current}>{icon && <Icon name={icon} />}{label}<Icon name="chevron-down" /></summary>
                <div className="store-mobile-subnav">
                    <a href={shop(path)} aria-current={current}>All {label}</a>
                    {entries.map(([name, key, value, entryIcon]) => <a key={name}
                        href={shop(path) + '?' + new URLSearchParams({ [key]: value })}>
                        <Icon name={entryIcon} />{name}
                    </a>)}
                </div>
            </details> : <a key={path} href={shop(path)} aria-current={current}>{icon && <Icon name={icon} />}{label}</a>;
        })}
    </nav>;
}

function DesktopNavigation({ page }) {
    const [expanded, setExpanded] = useState(null);
    const dismissTimer = useRef(null);
    const canHover = event => event.pointerType === 'mouse'
        && window.matchMedia(desktopMedia).matches;

    useEffect(() => () => clearTimeout(dismissTimer.current), []);

    return <nav className="store-nav" aria-label="Main navigation"
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(null); }}>
        {navigation.map(([label, path, icon]) => {
            const entries = categoryMenus[path];
            const open = expanded === path;
            return <div className="store-nav-item" key={path}
                onPointerEnter={event => {
                    if (!canHover(event)) return;
                    clearTimeout(dismissTimer.current);
                    setExpanded(entries ? path : null);
                }}
                onPointerLeave={event => {
                    if (!canHover(event) || !entries || event.currentTarget.contains(document.activeElement)) return;
                    clearTimeout(dismissTimer.current);
                    dismissTimer.current = setTimeout(() => setExpanded(current => current === path ? null : current), 130);
                }}
                onKeyDown={event => {
                    if (event.key === 'Escape' && open) {
                        clearTimeout(dismissTimer.current);
                        event.currentTarget.querySelector('button').focus();
                        setExpanded(null);
                    }
                }}>
                <a className="store-nav-link" href={shop(path)} aria-current={page === path ? 'page' : undefined}>
                    {icon && <Icon name={icon} />}{label}
                </a>
                {entries && <>
                    <button type="button" className="store-nav-toggle" aria-label={'Browse ' + label}
                        aria-expanded={open} aria-controls={'store-nav-' + path}
                        onClick={() => { clearTimeout(dismissTimer.current); setExpanded(open ? null : path); }}><Icon name={open ? 'chevron-up' : 'chevron-down'} /></button>
                    <div className="store-nav-panel" id={'store-nav-' + path} data-open={open} inert={!open}>
                        <ul>{entries.map(([name, key, value, entryIcon]) => <li key={name}>
                            <a href={shop(path) + '?' + new URLSearchParams({ [key]: value })}>
                                <span className="store-nav-entry-icon"><Icon name={entryIcon} /></span>{name}
                            </a>
                        </li>)}</ul>
                    </div>
                </>}
            </div>;
        })}
    </nav>;
}

function ThemeButton({ lightTheme, toggleTheme }) {
    return <button type="button" className="store-icon-button store-theme-toggle" aria-label="Light mode"
        aria-pressed={lightTheme} onClick={toggleTheme} title={lightTheme ? 'Switch to dark mode' : 'Switch to light mode'}>
        <Icon name={lightTheme ? 'moon-stars' : 'sun'} />
    </button>;
}

function Header({ assistant, page, count, session, lightTheme, toggleTheme }) {
    const [menuOpen, setMenuOpen] = useState(false);
    const menuButton = useRef(null);
    const header = useRef(null);
    const accountPath = session === 'signed-in' ? 'profile' : 'login';
    const accountLabel = session === 'signed-in' ? 'My Account' : 'Sign In';

    function closeMenu() {
        setMenuOpen(false);
        menuButton.current?.focus();
    }

    useEffect(() => {
        if (!menuOpen) return;
        const desktop = window.matchMedia(desktopMedia);
        const closeOnDesktop = event => { if (event.matches) setMenuOpen(false); };
        const closeOnOutside = event => {
            if (!header.current.contains(event.target) && !event.target.closest('dialog')) closeMenu();
        };
        const closeOnEscape = event => {
            if (event.key === 'Escape' && !event.target.closest('dialog')) closeMenu();
        };
        desktop.addEventListener('change', closeOnDesktop);
        document.addEventListener('pointerdown', closeOnOutside);
        document.addEventListener('keydown', closeOnEscape);
        return () => {
            desktop.removeEventListener('change', closeOnDesktop);
            document.removeEventListener('pointerdown', closeOnOutside);
            document.removeEventListener('keydown', closeOnEscape);
        };
    }, [menuOpen]);

    useLayoutEffect(() => {
        const element = header.current;
        const store = element.parentElement;
        const updateHeight = () => store.style.setProperty('--store-header-height', element.offsetHeight + 'px');
        updateHeight();
        const observer = new ResizeObserver(updateHeight);
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return <header ref={header} className="store-header">
        <div className="store-container store-header-inner">
            <Brand />
            <form className="store-search" role="search" action={shop('catalog')}>
                <input type="search" name="q" aria-label="Search products" placeholder="Smart search · e.g. games under 60 JOD"
                    defaultValue={new URLSearchParams(window.location.search).get('q') || ''} />
                <button type="submit" aria-label="Submit product search"><Icon name="search" /></button>
            </form>
            <div className="store-header-actions">
                <button type="button" className="store-icon-button store-mobile-menu-button" ref={menuButton}
                    aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen}
                    aria-controls="store-navigation" onClick={() => setMenuOpen(open => !open)}>
                    <Icon name={menuOpen ? 'x-lg' : 'list'} />
                </button>
                <ThemeButton lightTheme={lightTheme} toggleTheme={toggleTheme} />
                <a className="store-icon-button store-account-link" href={shop(accountPath)} aria-label={accountLabel}><Icon name="person" /></a>
                <a className="store-icon-button store-cart-link" href={shop('cart')} aria-label={`Shopping cart, ${count} items`}>
                    <Icon name="bag" />{count > 0 && <strong key={count}>{count}</strong>}
                </a>
            </div>
        </div>
        <div className="store-container store-navigation-row" id="store-navigation" data-menu-open={menuOpen}>
            {menuOpen && <MobileNavigation page={page} closeMenu={closeMenu} />}
            <div className="store-help-nav">
                <Button variant="outline" className="store-compare-nav-button" aria-haspopup="dialog"
                    onClick={() => {
                        if (menuOpen) closeMenu();
                        assistant.current.showModal();
                    }}><Icon name="headset" /> GameCore Help</Button>
            </div>
            <DesktopNavigation page={page} />
            <div className="store-compare-nav"><ProductComparison /></div>
        </div>
    </header>;
}

function Footer() {
    const groups = [
        ['Shop', [...categoryLinks, ['Deals', 'deals'], ['Auctions', 'auctions']]],
        ['GameCore', [['About Us', 'about'], ['Support', 'support'], ['My Account', 'profile'], ['My Cart', 'cart']]],
    ];

    return <footer className="store-footer">
        <div className="store-container">
            <div className="store-footer-inner">
                <div className="store-footer-brand">
                    <Brand />
                    <p>Gaming devices, games, and accessories for your setup.</p>
                </div>
                {groups.map(([title, links]) => <nav key={title} aria-label={title + ' footer links'}>
                    <h2>{title}</h2>
                    {links.map(([label, path]) => <a key={path} href={shop(path)}>{label}</a>)}
                </nav>)}
            </div>
            <p className="store-footer-legal">© {new Date().getFullYear()} GameCore. All rights reserved.</p>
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
    const assistant = useRef(null);
    const isAuth = page === "login" || page === "register";

    const [lightTheme, setLightTheme] = useState(() => {
        try {
            return window.localStorage.getItem('gamecore.store.theme') === 'light';
        } catch {
            return false;
        }
    });

    function toggleTheme() {
        const next = !lightTheme;
        setLightTheme(next);
        try {
            window.localStorage.setItem('gamecore.store.theme', next ? 'light' : 'dark');
        } catch {
            // The theme can still be changed when browser storage is unavailable.
        }
    }

    return <div className={isAuth ? "gamecore-store store-auth-page" : "gamecore-store"} data-store-theme={lightTheme ? "light" : "dark"}>
        <a className="store-skip" href="#store-main">Skip to main content</a>
        {isAuth ? <header className="store-auth-bar store-container">
            <BackLink href={shop()}>Back to home</BackLink>
            <Brand />
            <ThemeButton lightTheme={lightTheme} toggleTheme={toggleTheme} />
        </header> : <Header assistant={assistant} page={page} count={count} session={session} lightTheme={lightTheme} toggleTheme={toggleTheme} />}
        <main id="store-main" className={isAuth ? "store-container store-main store-auth-main" : "store-container store-main"} tabIndex={-1}>{children}</main>
        {!isAuth && <Assistant dialog={assistant} productId={page === 'product' ? window.location.pathname.split('/')[3] : undefined} />}
        {!isAuth && page !== "support" && <Footer />}
    </div>;
}
