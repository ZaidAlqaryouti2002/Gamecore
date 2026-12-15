import React, { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import { adminRequest } from '../adminRequest.js';

const fields = [
    ['name', 'Full name', 'text', 'name', 255],
    ['email', 'Email address', 'email', 'email', 255],
    ['phone', 'Phone number (optional)', 'tel', 'tel', 20],
];

export default function Profile() {
    const [profile, setProfile] = useState(null);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        adminRequest('profile', { signal: controller.signal })
            .then(result => setProfile(result.data))
            .catch(failure => { if (failure.name !== 'AbortError') setError(failure); });
        return () => controller.abort();
    }, []);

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
            setMessage('Profile updated.');
        } catch (failure) {
            setError(failure);
        } finally {
            setSaving(false);
        }
    }

    return <AdminLayout title="My Profile" activePage="Profile" description="Manage your administrator account details.">
        <section className="management-card admin-profile" aria-labelledby="admin-account-title">
            <h2 id="admin-account-title"><i className="bi bi-person-circle" aria-hidden="true" /> Account details</h2>
            {message && <p className="admin-profile-success" role="status">{message}</p>}
            {error && <p className="management-error" role="alert">{error.message} {error.status === 401 && <a href="/admin/login">Sign in as admin</a>}</p>}
            {!profile && !error && <p role="status">Loading profile...</p>}
            {profile && <form className="admin-profile-form" onSubmit={save}>
                {fields.map(([name, label, type, autoComplete, maxLength]) => (
                    <div key={name}>
                        <label htmlFor={'profile-' + name}>{label}</label>
                        <input id={'profile-' + name} name={name} type={type} autoComplete={autoComplete}
                            maxLength={maxLength} required={name !== 'phone'} value={profile[name] ?? ''}
                            aria-invalid={Boolean(error?.fields?.[name])}
                            onChange={event => setProfile({ ...profile, [name]: event.target.value })} />
                        {error?.fields?.[name] && <p className="management-error">{error.fields[name][0]}</p>}
                    </div>
                ))}
                <footer>
                    <a className="management-back" href="/dashboard">Cancel</a>
                    <button className="management-primary" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save changes'}</button>
                </footer>
            </form>}
        </section>
    </AdminLayout>;
}
