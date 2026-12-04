import React from 'react';
import AdminLayout from '../components/AdminLayout.jsx';

export default function Profile() {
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

