import React from 'react';
import AdminThemeToggle from './AdminThemeToggle.jsx';

export default function AdminSignInRequired() {
    return <main className="admin-main admin-access">
        <AdminThemeToggle />
        <section className="dashboard admin-access-card" aria-labelledby="admin-access-title">
            <span className="admin-access-icon"><i className="bi bi-shield-lock" aria-hidden="true" /></span>
            <h1 id="admin-access-title">Sign in to GameCore Admin</h1>
            <p>Use your admin account to manage your store.</p>
            <a className="dashboard-tool dashboard-insights-button" href="/admin/login">
                <i className="bi bi-box-arrow-in-right" aria-hidden="true" /> Sign in as admin
            </a>
        </section>
    </main>;
}
