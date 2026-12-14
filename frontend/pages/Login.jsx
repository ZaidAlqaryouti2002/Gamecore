import React, { useEffect, useState } from 'react';
import AdminThemeToggle from '../components/AdminThemeToggle.jsx';
import { adminRequest } from '../adminRequest.js';

export default function Login() {
    const [visible, setVisible] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        let mounted = true;
        document.title = 'Admin Sign In | GameCore';
        document.body.classList.add('auth-theme-soft', 'auth-theme-admin');
        import('../../backend/public/css/gamecore-auth.css');
        adminRequest('profile').then(() => {
            if (mounted) window.location.replace('/dashboard');
        }).catch(() => {});
        return () => {
            mounted = false;
            document.body.classList.remove('auth-theme-soft', 'auth-theme-admin');
        };
    }, []);

    async function signIn(event) {
        event.preventDefault();
        if (busy) return;
        const data = Object.fromEntries(new FormData(event.currentTarget));
        setBusy(true);
        setError('');
        try {
            await adminRequest('login', { method: 'POST', data, guest: true });
            window.location.replace('/dashboard');
        } catch (failure) {
            setError(failure.message);
            setBusy(false);
        }
    }

    return <>
        <a className="skip-link" href="#account-form">Skip to sign in</a>
        <main className="auth-layout">
            <section className="auth-panel" aria-labelledby="auth-title">
                <div className="auth-tools">
                    <a className="back-to-store" href="http://127.0.0.1:8000/"><i className="bi bi-arrow-left" aria-hidden="true" /> Back to home</a>
                    <AdminThemeToggle />
                </div>
                <header className="auth-heading"><span className="auth-brand">GameCore</span><h1 id="auth-title"><i className="bi bi-shield-lock" aria-hidden="true"></i> Admin sign in</h1><p>Sign in to manage GameCore.</p></header>
                <form id="account-form" onSubmit={signIn}>
                    <div className="form-field">
                        <label htmlFor="email">Email Address</label>
                        <div className="auth-input">
                          <i className="bi bi-envelope" aria-hidden="true"></i>
                          <input id="email" name="email" type="email" autoComplete="username" placeholder="Enter your email address" maxLength={254} required />
                        </div>
                    </div>
                    <div className="form-field">
                        <label htmlFor="password">Password</label>
                        <div className="password-field">
                            <i className="bi bi-lock" aria-hidden="true"></i>
                            <input id="password" name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" required />
                            <button type="button" className="password-toggle" aria-controls="password" aria-pressed={visible}
                                aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>
                                <i className={visible ? 'bi bi-eye-slash' : 'bi bi-eye'} aria-hidden="true" />
                            </button>
                        </div>
                    </div>
                    {error && <ul className="auth-message" role="alert"><li>{error}</li></ul>}
                    <button type="submit" className="auth-submit" disabled={busy}><i className="bi bi-box-arrow-in-right" aria-hidden="true"></i> {busy ? 'Signing in...' : 'Sign In'}</button>
                </form>
            </section>
        </main>
    </>;
}
