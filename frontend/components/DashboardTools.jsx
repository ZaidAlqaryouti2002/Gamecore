import React from 'react';
import ProductSalesExport from './ProductSalesExport.jsx';

const periods = [
    ['today', 'Today'], ['7', 'Last 7 days'], ['30', 'Last 30 days'],
    ['month', 'This month'], ['year', 'This year'], ['custom', 'Custom range'],
];

export default function DashboardTools({ period, start, end, today }) {
    return (
        <div className="dashboard-header-tools">
            <a className="dashboard-tool dashboard-insights-link" href="/insights">
                <i className="bi bi-stars" aria-hidden="true" /> AI Insights
            </a>
            <details className="dashboard-quick-actions" name="dashboard-tools">
                <summary className="dashboard-tool"><i className="bi bi-lightning-charge" aria-hidden="true" /> Quick Actions</summary>
                <nav className="dashboard-tool-panel" aria-label="Quick Actions">
                    {[['Categories', 'tags'], ['Products', 'box-seam'], ['Orders', 'receipt']].map(([name, icon]) => (
                        <a key={name} href={'/' + name.toLowerCase()}><i className={'bi bi-' + icon} aria-hidden="true" /> Manage {name}</a>
                    ))}
                    <ProductSalesExport />
                </nav>
            </details>
            <details name="dashboard-tools">
                <summary className="dashboard-tool">
                    <i className="bi bi-calendar3" aria-hidden="true" />
                    <span>Filter: {periods.find(([key]) => key === period)?.[1] ?? 'Last 7 days'}</span>
                    <i className="bi bi-chevron-down" aria-hidden="true" />
                </summary>
                <form action="/dashboard" method="GET" className="dashboard-tool-panel dashboard-revenue-filter-form" data-dashboard-filter>
                    <fieldset className="dashboard-period-options">
                        <legend>Reporting period</legend>
                        {periods.map(([key, label]) => <label key={key}><input type="radio" name="period" value={key} defaultChecked={key === period} />{label}</label>)}
                    </fieldset>
                    <div className="dashboard-custom-dates" data-custom-dates hidden={period !== 'custom'}>
                        <label htmlFor="report-start">Start date</label>
                        <input id="report-start" name="start" type="date" defaultValue={start} max={today} required disabled={period !== 'custom'} />
                        <label htmlFor="report-end">End date</label>
                        <input id="report-end" name="end" type="date" defaultValue={end} max={today} required disabled={period !== 'custom'} />
                    </div>
                    <p className="dashboard-filter-error" role="alert" data-calendar-error hidden />
                    <button type="submit">Apply Filter</button>
                </form>
            </details>
        </div>
    );
}
