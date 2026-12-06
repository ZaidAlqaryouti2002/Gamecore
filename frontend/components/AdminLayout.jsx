import React, { useState } from 'react';
import { adminRequest } from '../adminRequest.js';
import mark from '../../backend/public/assets/gc-ligature.svg';

const groups = [
    ['Main menu', [['Dashboard', 'grid'], ['Categories', 'tag'], ['Products', 'box-seam']]],
    ['Management', [['Users', 'people'], ['Orders', 'receipt'], ['Reviews', 'star']]],
];

export default function AdminLayout({ title, description, tools, activePage = title, children }) {
    const [open, setOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState('');

    async function logout() {
        setLoggingOut(true);
        setLogoutError('');
        try {
            await adminRequest('logout', { method: 'POST' });
            window.location.replace('/login');
        } catch (error) {
            if (error.status === 401) {
                window.location.replace('/login');
                return;
            }
            setLogoutError(error.message);
            setLoggingOut(false);
        }
    }

    const link = ([name, icon]) => (
        <a key={name} className="admin-nav-item" href={'/' + name.toLowerCase()} aria-current={activePage === name ? 'page' : undefined}>
            <i className={'bi bi-' + icon} aria-hidden="true" />{name}
        </a>
    );
    return <>
        <a className="admin-skip-link" href="#admin-content">Skip to content</a>
        <aside className="admin-sidebar" id="admin-sidebar" aria-label="Admin sidebar" data-react-open={open}>
            <div className="admin-brand">
                <a href="/dashboard"><img src={mark} alt="" width="44" height="28" /><span>Game<span className="admin-brand-accent">Core</span></span></a>
                <button type="button" className="admin-nav-close" aria-label="Close navigation" onClick={() => setOpen(false)}><i className="bi bi-x-lg" /></button>
            </div>
            <nav className="admin-nav" aria-label="Admin navigation">
                {groups.map(([name, links]) => <React.Fragment key={name}><h2 className="admin-nav-label">{name}</h2>{links.map(link)}</React.Fragment>)}
            </nav>
            <div className="admin-sidebar-bottom">{link(['Profile', 'person-circle'])}
                <button className="admin-nav-item admin-logout" type="button" disabled={loggingOut} onClick={logout}>
                    <i className="bi bi-box-arrow-right" aria-hidden="true" />Logout
                </button>
                {logoutError && <p role="alert">{logoutError}</p>}
            </div>
        </aside>
        <div className="admin-backdrop" hidden={!open} onClick={() => setOpen(false)} />
        <div className="admin-main">
            <header className="admin-topbar">
                <button type="button" className="admin-nav-toggle" aria-label="Open navigation" aria-expanded={open} aria-controls="admin-sidebar" onClick={() => setOpen(!open)}><i className="bi bi-list" /></button>
                <div className="admin-topbar-heading">
                    <h1>{title}</h1>
                    <p className={title === 'Dashboard' ? 'dashboard-description' : 'management-description'}>{description}</p>
                </div>
                {tools}
            </header>
            <main id="admin-content" className="admin-content" tabIndex={-1}>{children}</main>
        </div>
    </>;
}
