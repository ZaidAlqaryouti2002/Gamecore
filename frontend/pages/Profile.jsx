import React, { useEffect, useState } from 'react';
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
    const [photo, setPhoto] = useState(null);
    const [remove, setRemove] = useState(false);
    const preview = photo?.url || (!remove && saved?.photo);
    const [profile, setProfile] = useState(admin);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => () => {
        if (photo) URL.revokeObjectURL(photo.url);
    }, [photo]);

    function choosePhoto(file) {
        setMessage('');
        setError(null);
        if (file && (file.size > 2 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) {
            setError({ fields: { photo: ['Choose a JPG, PNG or WebP up to 2 MB.'] } });
            return;
        }
        setPhoto(file ? { file, url: URL.createObjectURL(file) } : null);
        setRemove(!file && Boolean(saved.photo));
    }

    async function save(event) {
        event.preventDefault();
        if (saving) return;
        const data = new FormData(event.currentTarget);
        data.set('_method', 'PATCH');
        if (photo) data.set('photo', photo.file);
        if (remove) data.set('remove_photo', '1');
        setSaving(true);
        setError(null);
        setMessage('');
        try {
            const result = await adminRequest('profile', { method: 'POST', data });
            setProfile(result.data);
            setSaved(result.data);
            setPhoto(null);
            setRemove(false);
            setMessage('Profile updated.');
        } catch (failure) {
            setError(failure);
        } finally {
            setSaving(false);
        }
    }

    const initials = saved?.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
    const changed = Boolean(photo) || remove || fields.some(([key]) => (profile?.[key] ?? '') !== (saved?.[key] ?? ''));

    function reset() {
        setProfile(saved);
        setPhoto(null);
        setRemove(false);
        setError(null);
        setMessage('');
    }

    return <AdminLayout profile={saved} title="My Profile" activePage="Profile" description="Manage your administrator account details.">
        {profile && <div className="admin-profile">
            <section className="management-card profile-identity" aria-label="Administrator profile">
                <span className="profile-avatar" aria-hidden="true">{preview ? <img src={preview} alt="" /> : initials}</span>
                <h2>{saved.name}</h2>
                <p>{saved.email}</p>
                <span className="profile-role"><i className="bi bi-shield-check" aria-hidden="true" />Administrator</span>
                <div className="profile-photo-actions">
                    <label className="profile-upload">
                        <i className="bi bi-camera" aria-hidden="true" />{preview ? 'Change photo' : 'Upload photo'}
                        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={saving}
                            onChange={event => {
                                const file = event.target.files[0];
                                if (file) choosePhoto(file);
                                event.target.value = '';
                            }} />
                    </label>
                    {preview && <button type="button" disabled={saving} onClick={() => choosePhoto(null)}>Remove</button>}
                </div>
                <small>JPG, PNG or WebP · Up to 2 MB</small>
                {error?.fields?.photo && <p className="management-error" role="alert">{error.fields.photo[0]}</p>}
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
