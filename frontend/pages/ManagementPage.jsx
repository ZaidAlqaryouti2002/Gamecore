import React from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import tables from '../admin-tables.json';

export default function ManagementPage({ resource }) {
    const [title, description, , singular, columns, , filter] = tables[resource];
    return <AdminLayout title={title} description={description}>
        <section className="management-card">
            <div className="management-toolbar">
                <label className="management-search"><i className="bi bi-search" aria-hidden="true" /><input type="search" aria-label={'Search ' + resource} placeholder={'Search ' + resource + '...'} /></label>
                {filter && <select aria-label={filter[1]} defaultValue=""><option value="">{filter[1]}</option></select>}
                <button className="management-primary" type="button" data-add disabled><i className="bi bi-plus-lg" /> Add {singular}</button>
            </div>
            <DataTable label={title} columns={[...columns.map(([key, label]) => ({ key, label })), { key: 'actions', label: 'Actions' }]} rows={[]} />
        </section>
    </AdminLayout>;
}
