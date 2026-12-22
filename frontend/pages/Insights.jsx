import React from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import ProductInsights from '../components/ProductInsights.jsx';

export default function Insights() {
    return (
        <AdminLayout title="Insights" description="Review product sales by period and identify products with no sales.">
            <div className="dashboard admin-insights">
                <ProductInsights />
            </div>
        </AdminLayout>
    );
}
