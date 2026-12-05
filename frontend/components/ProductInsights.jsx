import React, { useEffect, useState } from 'react';
import { adminRequest } from '../adminRequest.js';

function ProductList({ title, products, emptyMessage }) {
    return <div>
        <h3>{title}</h3>
        <ul className="dashboard-insight-list" role="list">
            {products.map(product => <li className="dashboard-insight-row" key={product.id}>
                <a className="dashboard-tool dashboard-insights-button" href={'/products/' + product.id}>{product.name}</a>
                <strong>{product.units_sold} {product.units_sold === 1 ? 'unit' : 'units'}</strong>
            </li>)}
            {!products.length && <li>{emptyMessage}</li>}
        </ul>
    </div>;
}

export default function ProductInsights() {
    const [report, setReport] = useState(null);
    const [error, setError] = useState('');
    const [summary, setSummary] = useState('');
    const [summaryError, setSummaryError] = useState('');
    const [analyzing, setAnalyzing] = useState(false);

    async function generateSummary() {
        if (analyzing) return;
        setAnalyzing(true);
        setSummaryError('');
        try {
            const result = await adminRequest('products/insights/summary', { method: 'POST' });
            setReport(result.report);
            setSummary(result.summary);
        } catch (failure) {
            setSummaryError(failure.message);
        } finally {
            setAnalyzing(false);
        }
    }

    useEffect(() => {
        const controller = new AbortController();
        adminRequest('products/insights', { signal: controller.signal })
            .then(setReport)
            .catch(failure => {
                if (failure.name !== 'AbortError') setError(failure.message);
            });
        return () => controller.abort();
    }, []);

    return <section className="dashboard-card dashboard-product-insights" aria-labelledby="product-insights-title">
        <header className="dashboard-card-heading">
            <div>
                <h2 id="product-insights-title">Product Insights</h2>
                <p>Last 30 days · delivered orders only</p>
            </div>
            <div className="dashboard-insights-period">
                {report && <span>From <time dateTime={report.period.start}>{report.period.start}</time> to <time dateTime={report.period.end}>{report.period.end}</time></span>}
                <i className="bi bi-bar-chart dashboard-icon" aria-hidden="true" />
            </div>
        </header>
        {error && <p role="alert">{error}</p>}
        {!report && !error && <p role="status">Loading product insights...</p>}
        {report && <div className="dashboard-product-insights-lists">
            <ProductList title="Top selling products"
                products={report.data.filter(product => product.units_sold > 0).slice(0, 3)}
                emptyMessage="No delivered sales in this period." />
            <ProductList title="Active products with no sales"
                products={report.data.filter(product => product.is_active && product.units_sold === 0).slice(0, 3)}
                emptyMessage="No active products without sales." />
        </div>}
        {report && <section className="dashboard-insights-summary" aria-labelledby="insights-summary-title">
            <header className="dashboard-card-heading">
                <div>
                    <h3 id="insights-summary-title">AI summary</h3>
                    <p>Review the sales figures and get a suggested next step.</p>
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
