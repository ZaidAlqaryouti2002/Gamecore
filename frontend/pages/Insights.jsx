import React from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import ProductInsights from '../components/ProductInsights.jsx';

export default function Insights() {
    return (
        <AdminLayout title="AI Insights" activePage="Dashboard" description="Review product sales and spot products with no sales.">
            <div className="dashboard">
                <p><a className="dashboard-tool dashboard-insights-button" href="/dashboard">Back to Dashboard</a></p>
                <ProductInsights />
            </div>
        </AdminLayout>
    );
}
