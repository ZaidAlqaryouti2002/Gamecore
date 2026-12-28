import React, { useEffect, useRef, useState } from 'react';
import AdminThemeToggle from './AdminThemeToggle.jsx';
import { desktopMedia } from './desktopMedia.js';
import { adminRequest } from '../adminRequest.js';
import mark from '../../backend/public/assets/gc-ligature.svg';

const groups = [
    ['Main menu', [['Dashboard', 'grid'], ['Insights', 'bar-chart'], ['Categories', 'tag'], ['Products', 'box-seam'], ['Auctions', 'clock']]],
    ['Management', [['Users', 'people'], ['Orders', 'receipt'], ['Reviews', 'star']]],
];

export const AdminProfileContext = React.createContext(null);

export default function AdminLayout({ title, description, tools, activePage = title, children, profile }) {
    const currentAdmin = React.useContext(AdminProfileContext);
    const photo = (profile ?? currentAdmin)?.photo;
    const [open, setOpen] = useState(false);
    const toggle = useRef(null);
    const sidebar = useRef(null);
    const closeButton = useRef(null);
    const [loggingOut, setLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState('');

    useEffect(() => {
        if (!open) return;
        closeButton.current?.focus();
        const desktop = window.matchMedia(desktopMedia);
        const handleResize = event => {
            if (event.matches) setOpen(false);
        };
        desktop.addEventListener('change', handleResize);
        return () => desktop.removeEventListener('change', handleResize);
    }, [open]);

    function closeNavigation() {
        setOpen(false);
        requestAnimationFrame(() => toggle.current?.focus());
    }

    function handleNavigationKeys(event) {
        if (!open) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            closeNavigation();
        }
        if (event.key === 'Tab') {
            const links = sidebar.current.querySelectorAll('a[href], button:not(:disabled)');
            const first = links[0];
            const last = links[links.length - 1];
            if (event.shiftKey && document.activeElement === first || !event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                (event.shiftKey ? last : first)?.focus();
            }
        }
    }

    async function logout() {
        setLoggingOut(true);
        setLogoutError('');
        try {
            await adminRequest('logout', { method: 'POST' });
            window.location.replace('/admin/login');
        } catch (error) {
            if (error.status === 401) {
                window.location.replace('/admin/login');
                return;
            }
            setLogoutError(error.message);
            setLoggingOut(false);
        }
    }

    const link = ([name, icon]) => (
        <a key={name} className="admin-nav-item" href={'/' + name.toLowerCase()} aria-current={activePage === name ? 'page' : undefined}>
            {name === 'Profile' && photo
                ? <img className="admin-nav-avatar" src={photo} alt="" />
                : <i className={'bi bi-' + icon} aria-hidden="true" />}
            {name}
        </a>
    );
    return <>
        <a className="admin-skip-link" href="#admin-content" inert={open}>Skip to content</a>
        <aside className="admin-sidebar" id="admin-sidebar" aria-label="Admin sidebar" data-react-open={open} ref={sidebar}
            role={open ? 'dialog' : undefined} aria-modal={open || undefined} onKeyDown={handleNavigationKeys}
            onClick={event => { if (open && event.target.closest('a[href]')) setOpen(false); }}>
            <div className="admin-brand">
                <a href="/dashboard"><img src={mark} alt="" width="44" height="28" /><span>Game<span className="admin-brand-accent">Core</span></span></a>
                <button type="button" className="admin-nav-close" aria-label="Close navigation" ref={closeButton} onClick={closeNavigation}><i className="bi bi-x-lg" /></button>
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
        <div className="admin-backdrop" hidden={!open} onClick={closeNavigation} />
        <div className="admin-main" inert={open}>
            <header className="admin-topbar">
                <button type="button" className="admin-nav-toggle" aria-label="Open navigation" aria-expanded={open} aria-controls="admin-sidebar" ref={toggle} onClick={() => setOpen(true)}><i className="bi bi-list" /></button>
                <div className="admin-topbar-heading">
                    <h1>{title}</h1>
                    <p className={title === 'Dashboard' ? 'dashboard-description' : 'management-description'}>{description}</p>
                </div>
                <AdminThemeToggle />
                {tools}
            </header>
            <main id="admin-content" className="admin-content" tabIndex={-1}>{children}</main>
        </div>
    </>;
}
