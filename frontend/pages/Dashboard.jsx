import React from 'react';
import AdminLayout from '../components/AdminLayout.jsx';

export function Profile() {
    return <AdminLayout title="Profile" description="Manage your administrator account details.">
        <section className="management-card admin-profile">
            <h2><i className="bi bi-person-circle" /> Account details</h2>
            <form className="admin-profile-form">
                {['Full name', 'Email address', 'Phone number (optional)'].map((label, index) => (
                    <div key={label}><label htmlFor={'profile-' + index}>{label}</label><input id={'profile-' + index} disabled /></div>
                ))}
                <footer><a className="management-back" href="/dashboard">Cancel</a><button className="management-primary" type="button" disabled>Save changes</button></footer>
            </form>
        </section>
    </AdminLayout>;
}

function DashboardCard({ title, description, children }) {
    return <section className="dashboard-card">
        <header className="dashboard-card-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div></header>
        {children}
    </section>;
}

export function Dashboard() {
    const tools = <div className="dashboard-header-tools">
        <details className="dashboard-quick-actions">
            <summary className="dashboard-tool"><i className="bi bi-lightning-charge" /> Quick Actions</summary>
            <nav className="dashboard-tool-panel" aria-label="Quick Actions">
                {['Categories', 'Products', 'Orders'].map(name => <a key={name} href={'/' + name.toLowerCase()}>Manage {name}</a>)}
            </nav>
        </details>
        <button type="button" className="dashboard-tool" disabled><i className="bi bi-calendar3" /> Filter: Last 7 days</button>
    </div>;
    return <AdminLayout title="Dashboard" description="A quick overview of your store, orders, and daily tasks." tools={tools}>
        <div className="dashboard">
            <dl className="dashboard-metrics">
                {[['Total Revenue', 'cash-stack'], ['Total Orders', 'bag'], ['Customers Who Ordered', 'people'], ['Average Order Value', 'cash']].map(([name, icon]) => (
                    <div key={name} className="dashboard-card dashboard-metric"><dt>{name}</dt><dd>&mdash;</dd><i className={'dashboard-icon bi bi-' + icon} aria-hidden="true" /></div>
                ))}
            </dl>
            <div className="dashboard-grid">
                <DashboardCard title="Overview">
                    <div className="dashboard-metric-switch">{['Revenue', 'Orders', 'Profit'].map(name => <button key={name} type="button" disabled>{name}</button>)}</div>
                    <div className="dashboard-chart" />
                </DashboardCard>
                <DashboardCard title="Orders & Inventory" description="Orders by period · current stock" />
                <DashboardCard title="Recent Orders" description="Latest orders across all dates" />
                <DashboardCard title="Recent Activity" description="Latest orders, registrations, and reviews" />
                <div className="dashboard-catalog-grid">
                    <DashboardCard title="Sales by Category" />
                    <DashboardCard title="Most Wishlisted" />
                </div>
            </div>
        </div>
    </AdminLayout>;
}
