import React, { useState } from 'react';
import AdminLayout, { AdminProfileContext } from '../components/AdminLayout.jsx';
import { adminRequest } from '../adminRequest.js';

const fields = [
    ['name', 'Full name', 'text', 'name', 255],
    ['email', 'Email address', 'email', 'email', 255],
    ['phone', 'Phone number (optional)', 'tel', 'tel', 20],
];

export default function Profile() {
    const admin = React.useContext(AdminProfileContext);
    const [saved, setSaved] = useState(admin);
    const [profile, setProfile] = useState(admin);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState('');
    const [saving, setSaving] = useState(false);

    async function save(event) {
        event.preventDefault();
        if (saving) return;
        const data = Object.fromEntries(new FormData(event.currentTarget));
        setSaving(true);
        setError(null);
        setMessage('');
        try {
            const result = await adminRequest('profile', { method: 'PATCH', data });
            setProfile(result.data);
            setSaved(result.data);
            setMessage('Profile updated.');
        } catch (failure) {
            setError(failure);
        } finally {
            setSaving(false);
        }
    }

    const initials = saved?.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
    const changed = fields.some(([key]) => (profile?.[key] ?? '') !== (saved?.[key] ?? ''));

    function reset() {
        setProfile(saved);
        setError(null);
        setMessage('');
    }

    return <AdminLayout title="My Profile" activePage="Profile" description="Manage your administrator account details.">
        {profile && <div className="admin-profile">
            <section className="management-card profile-identity" aria-label="Administrator profile">
                <span className="profile-avatar" aria-hidden="true">{initials}</span>
                <h2>{saved.name}</h2>
                <p>{saved.email}</p>
                <span className="profile-role"><i className="bi bi-shield-check" aria-hidden="true" />Administrator</span>
            </section>
            <section className="management-card profile-details" aria-labelledby="admin-account-title">
                <h2 id="admin-account-title">Account details</h2>
                <form className="admin-profile-form" onSubmit={save}>
                    {fields.map(([name, label, type, autoComplete, maxLength]) => (
                        <div key={name}>
                            <label htmlFor={'profile-' + name}>{label}</label>
                            <input id={'profile-' + name} name={name} type={type} autoComplete={autoComplete}
                                maxLength={maxLength} required={name !== 'phone'} value={profile[name] ?? ''} readOnly={saving}
                                aria-invalid={Boolean(error?.fields?.[name])}
                                aria-describedby={error?.fields?.[name] ? name + '-error' : undefined}
                                onChange={event => {
                                    setProfile({ ...profile, [name]: event.target.value });
                                    setMessage('');
                                    if (error?.fields?.[name]) setError({ ...error, fields: { ...error.fields, [name]: null } });
                                }} />
                            {error?.fields?.[name] && <p id={name + '-error'} role="alert" className="management-error">{error.fields[name][0]}</p>}
                        </div>
                    ))}
                    {error && !Object.keys(error.fields ?? {}).length && <p className="management-error" role="alert">{error.message} {error.status === 401 && <a href="/admin/login">Sign in as admin</a>}</p>}
                    <footer>
                        {message && <span className="admin-profile-success" role="status">{message}</span>}
                        <button type="button" disabled={!changed || saving} onClick={reset}>Reset</button>
                        <button className="management-primary" type="submit" disabled={!changed || saving}>
                            <i className="bi bi-check2" aria-hidden="true" />{saving ? 'Saving...' : 'Save changes'}
                        </button>
                    </footer>
                </form>
            </section>
        </div>}
    </AdminLayout>;
}
