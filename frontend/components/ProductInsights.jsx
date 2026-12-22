import React, { useEffect, useRef, useState } from 'react';
import { adminRequest } from '../adminRequest.js';
import { exportInsights } from './ProductSalesExport.jsx';
import ProductPerformance, { SalesChange } from './ProductPerformance.jsx';

const reportDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

function ReportPeriod({ period }) {
    return <><time dateTime={period.start}>{reportDate.format(new Date(period.start))}</time>
        {' – '}<time dateTime={period.end}>{reportDate.format(new Date(period.end))}</time></>;
}

function ProductList({ title, products, emptyMessage }) {
    return <div>
        <h3>{title}</h3>
        <ul className="dashboard-insight-list" role="list">
            {products.map(product => <li key={product.id}>
                <a className="dashboard-insight-row" href={'/products/' + product.id}>
                    <span>{product.name}</span>
                    <strong>{product.units_sold} {product.units_sold === 1 ? 'unit' : 'units'}</strong>
                    <i className="bi bi-chevron-right" aria-hidden="true" />
                </a>
            </li>)}
            {!products.length && <li className="dashboard-insight-empty">{emptyMessage}</li>}
        </ul>
    </div>;
}

export default function ProductInsights() {
    const [days, setDays] = useState('30');
    const [report, setReport] = useState(null);
    const [error, setError] = useState('');
    const [exportError, setExportError] = useState('');
    const [summary, setSummary] = useState('');
    const [summaryError, setSummaryError] = useState('');
    const [analyzing, setAnalyzing] = useState(false);
    const request = useRef(null);

    function changePeriod(event) {
        request.current?.abort();
        setReport(null);
        setError('');
        setExportError('');
        setSummary('');
        setSummaryError('');
        setAnalyzing(false);
        setDays(event.target.value);
    }

    function download() {
        setExportError('');
        try {
            exportInsights(report);
        } catch {
            setExportError('Could not export the report. Try again.');
        }
    }

    async function generateSummary() {
        if (analyzing) return;
        const { signal } = request.current;
        setAnalyzing(true);
        setSummaryError('');
        try {
            const result = await adminRequest('products/insights/summary', { method: 'POST', data: { days }, signal });
            if (signal.aborted) return;
            setSummary(result.summary);
        } catch (failure) {
            if (!signal.aborted) setSummaryError(failure.message);
        } finally {
            if (!signal.aborted) setAnalyzing(false);
        }
    }

    useEffect(() => {
        const controller = new AbortController();
        request.current = controller;
        adminRequest('products/insights?' + new URLSearchParams({ days }), { signal: controller.signal })
            .then(data => { if (!controller.signal.aborted) setReport(data); })
            .catch(failure => {
                if (!controller.signal.aborted) setError(failure.message);
            });
        return () => controller.abort();
    }, [days]);

    const currentUnits = report?.data.reduce((total, product) => total + product.units_sold, 0);
    const previousUnits = report?.data.reduce((total, product) => total + product.previous_units_sold, 0);

    return <section className="dashboard-card dashboard-product-insights" aria-labelledby="product-insights-title">
        <header className="dashboard-card-heading">
            <div>
                <h2 id="product-insights-title">Product Insights</h2>
                <p>Delivered orders only</p>
            </div>
            <div className="dashboard-insights-period">
                <i className="bi bi-bar-chart dashboard-icon" aria-hidden="true" />
                {report && <div><ReportPeriod period={report.period} />
                    <small className="dashboard-sales-comparison">Previous: <ReportPeriod period={report.previous_period} /></small>
                </div>}
            </div>
        </header>
        <div className="dashboard-insights-filters">
            <label>Period <select value={days} onChange={changePeriod}>
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
            </select></label>
            <button type="button" className="dashboard-tool dashboard-insights-button" disabled={!report} onClick={download}>
                <i className="bi bi-download" aria-hidden="true" /> Export CSV
            </button>
        </div>
        {exportError && <p className="management-error" role="alert">{exportError}</p>}
        {error && <p role="alert">{error}</p>}
        {!report && !error && <p role="status">Loading product insights...</p>}
        {report && <dl className="dashboard-product-totals" aria-label="Period summary">
            <div><dt>Units sold</dt><dd>{currentUnits}</dd>
                <small className="dashboard-sales-comparison"><SalesChange current={currentUnits} previous={previousUnits} /> units vs. previous ({previousUnits})</small>
            </div>
            <div><dt>Products sold</dt><dd>{report.data.filter(product => product.units_sold > 0).length}</dd></div>
            <div><dt>Active products with no sales</dt><dd>{report.data.filter(product => product.is_active && product.units_sold === 0).length}</dd></div>
        </dl>}
        {report && <div className="dashboard-product-insights-lists">
            <ProductList title="Top selling products"
                products={report.data.filter(product => product.units_sold > 0).slice(0, 3)}
                emptyMessage="No delivered sales in this period." />
            <ProductList title="Active products with no sales"
                products={report.data.filter(product => product.is_active && product.units_sold === 0).slice(0, 3)}
                emptyMessage="No active products without sales." />
        </div>}
        {report && <ProductPerformance products={report.data} />}
        {report && <section className="dashboard-insights-summary" aria-labelledby="insights-summary-title">
            <header className="dashboard-card-heading">
                <div>
                    <h3 id="insights-summary-title">AI summary</h3>
                    <p>Generate an optional summary for this reporting period.</p>
                </div>
                <button type="button" className="dashboard-tool dashboard-insights-button" disabled={analyzing} onClick={generateSummary}>
                    <i className="bi bi-stars" aria-hidden="true" /> {analyzing ? 'Analyzing…' : 'Generate insights'}
                </button>
            </header>
            <div role="status" aria-live="polite">{summary && <p className="dashboard-insights-summary-text">{summary}</p>}</div>
            {summaryError && <p className="management-error" role="alert">{summaryError}</p>}
        </section>}
    </section>;
}
