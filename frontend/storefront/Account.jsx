import React, { useState } from 'react';
import banner from './assets/auth-gaming.png';
import { Breadcrumb, Button, EmptyState, Icon } from './StoreControls.jsx';
import { SignOut } from './StoreLayout.jsx';
import { submitAccountForm } from './useCustomerSession.js';
import { shop } from './storefrontData.js';

function Field({ name, label, type = 'text', error, hint, ...props }) {
    const [visible, setVisible] = useState(false);
    const password = type === 'password';
    return <div className="store-field">
        <label htmlFor={'account-' + name}>{label}</label>
        <div className={password ? 'store-password' : undefined}>
            <input id={'account-' + name} name={name} type={password && visible ? 'text' : type}
                aria-invalid={error ? true : undefined}
                aria-describedby={[hint && name + '-hint', error && name + '-error'].filter(Boolean).join(' ') || undefined} {...props} />
            {password && <button type="button" tabIndex={0} aria-controls={'account-' + name}
                aria-label={(visible ? 'Hide ' : 'Show ') + label.toLowerCase()} aria-pressed={visible}
                onClick={() => setVisible(!visible)}><Icon name={visible ? 'eye-slash' : 'eye'} /></button>}
        </div>
        {hint && <small id={name + '-hint'}>{hint}</small>}
        {error && <small id={name + '-error'} className="store-error" role="alert">{error}</small>}
    </div>;
}

export function AccountForm({ register, session }) {
    const [busy, setBusy] = useState(false);
    const [fields, setFields] = useState({});
    const [error, setError] = useState('');
    const title = register ? 'Create an account' : 'Welcome back';
    const action = register ? 'Sign Up' : 'Sign In';

    async function submit(event) {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const errors = {};
        if (register && String(data.get('name')).trim().length < 2) errors.name = ['Enter your full name.'];
        if (!form.elements.email.value.trim()) errors.email = ['Enter your email address.'];
        else if (form.elements.email.validity.typeMismatch) errors.email = ['Enter a valid email address.'];
        if (!data.get('password')) errors.password = ['Enter your password.'];
        else if (register && !/^(?=.*\d).{8,}$/.test(data.get('password'))) errors.password = ['Use at least 8 characters, including a number.'];
        if (register && (!data.get('password_confirmation') || data.get('password') !== data.get('password_confirmation'))) {
            errors.password_confirmation = ['Enter the same password again.'];
        }

        setError('');
        setFields(errors);
        if (Object.keys(errors).length) {
            form.elements[Object.keys(errors)[0]].focus();
            return;
        }

        setBusy(true);
        try {
            await submitAccountForm(register ? 'register' : 'login', data);
            window.location.assign(shop());
        } catch (failure) {
            const errors = failure.fields ?? {};
            setFields(errors);
            const firstField = form.elements[Object.keys(errors)[0]];
            if (firstField) firstField.focus();
            else setError(failure.message);
            setBusy(false);
        }
    }

    return <section className="store-panel store-auth">
        <div className="store-auth-art" style={{ backgroundImage: `linear-gradient(0deg, #17191bcc, transparent 75%), url("${banner}")` }}>
            <h2>Make it your setup.</h2><p>Consoles, games, and accessories.</p>
        </div>
        <div className="store-auth-content">
            <h1>{title}</h1>
            <p>{register ? 'Sign up to create your GameCore account.' : 'Sign in to your GameCore account.'}</p>
            {session === 'signed-in' ? <Button href={shop('profile')}>Go to My Profile</Button> :
                <form onSubmit={submit} noValidate>
                    {register && <Field name="name" label="Full Name" placeholder="Enter your full name" autoComplete="name"
                        minLength={2} maxLength={80} required error={fields.name?.[0]} />}
                    <Field name="email" label="Email Address" type="email" placeholder="Enter your email" autoComplete="username"
                        maxLength={254} required error={fields.email?.[0]} />
                    <Field name="password" label="Password" type="password" placeholder={register ? 'Create a password' : 'Enter your password'}
                        autoComplete={register ? 'new-password' : 'current-password'} maxLength={register ? 72 : 255}
                        required hint={register ? 'Use at least 8 characters, including a number.' : undefined} error={fields.password?.[0]} />
                    {register ? <Field name="password_confirmation" label="Confirm Password" type="password" placeholder="Confirm your password"
                        autoComplete="new-password" maxLength={72} required error={fields.password_confirmation?.[0]} />
                        : <label className="store-remember"><input type="checkbox" name="remember" value="1" /> Remember me</label>}
                    {error && <p role="alert" className="store-error">{error}</p>}
                    <Button type="submit" disabled={busy || session === 'loading'}>{busy ? 'Please wait…' : action}</Button>
                </form>}
            <p className="store-auth-switch">{register ? 'Already have an account? ' : 'New to GameCore? '}
                <a href={shop(register ? 'login' : 'register')}>{register ? 'Sign In' : 'Sign Up'}</a></p>
        </div>
    </section>;
}

export function CustomerProfile({ session, cart }) {
    return <>
        <Breadcrumb>My Profile</Breadcrumb><h1>My Profile</h1><p>Manage your account details.</p>
        {session === 'loading' && <p role="status">Checking your session…</p>}
        {session === 'unavailable' && <EmptyState title="Account unavailable">Your session could not be verified. Try refreshing the page.</EmptyState>}
        {session === 'guest' && <EmptyState title="Sign in to view your account" action={<Button href={shop('login')}>Sign In</Button>} />}
        {session === 'signed-in' && <div className="store-profile-layout">
            <aside className="store-panel store-profile-summary">
                <span className="store-icon-tile"><Icon name="person" /></span>
                <h2>My Account</h2>
                <p>Cart items <strong>{cart.count}</strong></p>
                <a href={shop('cart')}>View cart <Icon name="arrow-right" /></a>
                <SignOut />
            </aside>
            <section className="store-panel store-profile-fields">
                <h2>Personal Information</h2>
                <p>Profile details and updates are currently unavailable.</p>
                <Field name="name" label="Full name" disabled />
                <Field name="email" label="Email address" type="email" disabled />
                <Button disabled>Save Changes</Button>
            </section>
        </div>}
    </>;
}
