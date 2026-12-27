import React, { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import AdminSignInRequired from '../components/AdminSignInRequired.jsx';
import DashboardTools from '../components/DashboardTools.jsx';

const money = new Intl.NumberFormat('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function Status({ value }) {
    const label = value.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    return <span className={'dashboard-status dashboard-status--' + value}>{label}</span>;
}

function DashboardCard({ id, title, description, icon, action, className = '', children }) {
    return (
        <section className={'dashboard-card ' + className} aria-labelledby={id}>
            <header className={'dashboard-card-heading' + (id === 'recent-orders-title' ? ' dashboard-recent-heading' : '')}>
                <div><h2 id={id}>{title}</h2><p>{description}</p></div>
                {action}
                {icon && <i className={'bi bi-' + icon + ' dashboard-icon'} aria-hidden="true" />}
            </header>
            {children}
        </section>
    );
}

function SummaryTable({ columns, rows }) {
    return <table className="dashboard-table">
        <thead><tr><th scope="col">{columns[0]}</th><th scope="col" className="dashboard-number">{columns[1]}</th></tr></thead>
        <tbody>{rows.map(([key, value, label]) => <tr key={key}><th scope="row">{label ?? key}</th><td className="dashboard-number">{value}</td></tr>)}</tbody>
    </table>;
}

function Overview({ preview, revenue, orders }) {
    const tabs = <div className="dashboard-metric-switch" role="group" aria-label="Chart metric">
        {['Revenue', 'Orders', 'Profit'].map(label => (
            <button key={label} type="button" data-chart-metric={label.toLowerCase()} aria-pressed={label === 'Revenue'}>{label === 'Profit' ? 'Gross Profit' : label}</button>
        ))}
    </div>;
    return <DashboardCard id="revenue-title" className="dashboard-revenue" title="Overview" description={preview.range} action={tabs}>
        <p className="dashboard-revenue-total" data-chart-total data-orders={orders}>{money.format(revenue)} <small>JOD</small></p>
        <p className="dashboard-chart-note" data-chart-note>Delivered orders by order date, including delivery fees.</p>
        <div className="dashboard-chart" data-revenue-chart data-known={preview.costedUnits} data-missing={preview.missingCostUnits}>
            <p className="dashboard-chart-empty" data-chart-empty hidden>No recorded costs for delivered items in this period.</p>
            <svg role="group" aria-label="Revenue trend in JOD" />
            <ul className="dashboard-chart-values" aria-label="Revenue by date range in JOD">
                {preview.chart.map(bucket => <li key={bucket.date} data-cents={bucket.cents} data-profit={bucket.profitCents} data-label={bucket.date} data-axis={bucket.axis} data-orders={bucket.orders}>
                    {bucket.date}: {money.format(bucket.cents / 100)} JOD
                </li>)}
            </ul>
        </div>
    </DashboardCard>;
}

function RecentOrders({ rows }) {
    return <DashboardCard id="recent-orders-title" title="Recent Orders" description="Latest orders across all dates"
        action={<a className="dashboard-tool" href="/orders">View all orders</a>}>
        <div className="dashboard-table-wrap" role="region" aria-labelledby="recent-orders-title" tabIndex={0}>
            <table className="dashboard-table dashboard-recent-table">
                <thead><tr>{['Customer', 'Order ID', 'Product', 'Status', 'Amount'].map(label => <th key={label} scope="col" className={label === 'Amount' ? 'dashboard-number' : undefined}>{label}</th>)}</tr></thead>
                <tbody>{rows.map(({ id, customer, email, product, extraItems, status, total }) => <tr key={id}>
                    <th scope="row"><div className="dashboard-customer"><span className="dashboard-customer-avatar" aria-hidden="true">{customer[0]}</span><div>{customer}<small>{email}</small></div></div></th>
                    <td className="dashboard-nowrap">#GC-{id}</td><td>{product ?? '—'}{extraItems > 0 && <small>+{extraItems} more</small>}</td><td><Status value={status} /></td>
                    <td className="dashboard-number dashboard-nowrap"><strong>{money.format(total)}</strong> JOD</td>
                </tr>)}{!rows.length && <tr><td colSpan={5}>No orders yet.</td></tr>}</tbody>
            </table>
        </div>
    </DashboardCard>;
}

export default function Dashboard() {
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        const controller = new AbortController();
        async function load() {
            try {
                const response = await fetch('/api/admin/dashboard' + window.location.search, {
                    headers: { Accept: 'application/json' },
                    signal: controller.signal,
                });
                const payload = await response.json();
                if (!response.ok) {
                    setError({ status: response.status, message: payload.message });
                    return;
                }
                setData(payload);
            } catch (failure) {
                if (failure.name !== 'AbortError') setError({ message: 'Could not load the dashboard.' });
            }
        }
        load();
        return () => controller.abort();
    }, []);

    useEffect(() => {
        if (data) import('../../backend/public/js/admin-dashboard.js');
    }, [data]);

    const description = 'A quick overview of your store, orders, and daily tasks.';
    if (error?.status === 401 || error?.status === 403) return <AdminSignInRequired />;
    if (!data) {
        return <AdminLayout title="Dashboard" description={description}>
            {!error ? <p role="status">Loading dashboard…</p> : <div role="alert">
                <p>{error.message}</p>
                <a href="/dashboard">Return to the default reporting period</a>
            </div>}
        </AdminLayout>;
    }

    return <AdminLayout title="Dashboard" description={description} tools={<DashboardTools {...data} />}>
        <div className="dashboard">
            <dl className="dashboard-metrics" aria-label="Store performance for the selected period">
                {data.metrics.map(([label, value, icon, description]) => <div key={label} className="dashboard-card dashboard-metric">
                    <dt>{label}</dt><dd>{value}</dd><dd className="dashboard-metric-description">{description}</dd>
                    <i className={'bi bi-' + icon + ' dashboard-icon'} aria-hidden="true" />
                </div>)}
            </dl>
            <div className="dashboard-grid">
                <Overview preview={data} revenue={data.revenue} orders={data.orders} />
                <DashboardCard id="operations-title" title="Orders & Inventory" description="Orders by period · current stock" icon="boxes">
                    <div className="dashboard-table-wrap" role="region" aria-labelledby="operations-title" tabIndex={0}>
                        <SummaryTable columns={['Order status', 'Orders']} rows={Object.entries(data.statusCounts).map(([key, count]) => [key, count, <Status value={key} />])} />
                        <SummaryTable columns={['Inventory', 'Products']} rows={ [['Low stock (1–5 units)', data.lowStock], ['Out of stock', data.outOfStock]] } />
                    </div>
                </DashboardCard>
                <RecentOrders rows={data.recentOrders} />
                <DashboardCard id="recent-activity-title" title="Recent Activity" description="Latest orders, registrations, and reviews" icon="activity">
                    <ul className="dashboard-activity" role="list">{data.activity.map(({ title, detail, icon, type, time, date }, index) => (
                        <li key={index}><i className={'bi bi-' + icon + ' dashboard-icon dashboard-event-' + type} aria-hidden="true" />
                            <div><strong>{title}</strong><p>{detail}</p><time dateTime={date}>{time}</time></div>
                        </li>
                    ))}{!data.activity.length && <li>No store activity yet.</li>}</ul>
                </DashboardCard>
                <div className="dashboard-catalog-grid">
                    <DashboardCard id="category-sales-title" title="Sales by Category" description="Item revenue in period · delivered orders only" icon="tags">
                        <ul className="dashboard-insight-list" role="list">
                            {data.categorySales.map(category => <li key={category.name}>
                                <div className="dashboard-insight-row"><span>{category.name}</span><strong>{money.format(category.revenue)} JOD</strong></div>
                                <meter className="dashboard-category-meter" min="0" max={data.peakCategorySales || 1} value={category.revenue} aria-hidden="true" />
                            </li>)}
                            {!data.categorySales.length && <li>No delivered sales in this period.</li>}
                        </ul>
                    </DashboardCard>
                    <DashboardCard id="wishlisted-title" title="Most Wishlisted" description="Top 3 products by current wishlist saves" icon="heart">
                        <ul className="dashboard-insight-list" role="list">{data.mostWishlisted.map(product => <li className="dashboard-insight-row" key={product.name}>
                            <span>{product.name}</span><strong>{product.customers} {Number(product.customers) === 1 ? 'customer' : 'customers'}</strong>
                        </li>)}{!data.mostWishlisted.length && <li>No products saved to wishlists yet.</li>}</ul>
                    </DashboardCard>
                </div>
            </div>
        </div>
    </AdminLayout>;
}
