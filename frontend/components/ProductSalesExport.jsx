import React, { useState } from 'react';
import { adminRequest } from '../adminRequest.js';

function csvCell(value) {
    const text = String(value ?? '');
    // Prevent spreadsheet apps from evaluating product names as formulas.
    const safe = /^[\s\uFEFF]*[=+\-@＝＋－＠]|^[\t\r\n]/u.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
}

export function exportInsights(report) {
    const { start, end } = report.period;
    const header = ['Product ID', 'Product name', 'Units sold', 'Active', 'Period start', 'Period end'];
    const rows = report.data.map(product => [
        product.id, product.name, product.units_sold, product.is_active ? 'Yes' : 'No', start, end,
    ]);
    const csv = [header, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
    const download = document.createElement('a');
    download.href = url;
    download.download = 'gamecore-product-insights-' + start + '-to-' + end + '.csv';
    document.body.appendChild(download);
    try {
        download.click();
    } finally {
        download.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
}

export default function ProductSalesExport() {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    async function download() {
        if (busy) return;
        setBusy(true);
        setError('');
        try {
            exportInsights(await adminRequest('products/insights'));
        } catch (failure) {
            setError(failure.message);
        } finally {
            setBusy(false);
        }
    }

    return <>
        <button type="button" className="dashboard-export-action" disabled={busy} onClick={download}
            title="Export product sales from delivered orders in the last 30 days">
            <i className="bi bi-download" aria-hidden="true" /> {busy ? 'Preparing CSV…' : 'Export sales CSV'}
        </button>
        {error && <p className="management-error" role="alert">{error}</p>}
    </>;
}
