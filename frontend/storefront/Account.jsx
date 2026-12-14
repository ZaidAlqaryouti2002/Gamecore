import React, { useEffect, useState } from 'react';
import './account.css';
import { Button, EmptyState, Icon } from './StoreControls.jsx';
import { SignOut } from './StoreLayout.jsx';
import { submitAccountForm } from './useCustomerSession.js';
import { storeRequest } from './storeRequest.js';
import { money, shop } from './storefrontData.js';

function Field({ icon, name, label, type = 'text', error, hint, ...props }) {
    const [visible, setVisible] = useState(false);
    const password = type === 'password';
    return <div className="store-field">
        <label htmlFor={'account-' + name}>{label}</label>
        <div className={password ? 'store-input-icon store-password' : icon ? 'store-input-icon' : undefined}>
            {icon && <Icon name={icon} />}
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

const googleFeedback = {
    cancelled: 'Google sign-in was cancelled. You can try again.',
    failed: 'Could not sign in with Google. Please try again.',
    unverified: 'Use a Google account with a verified email address.',
    existing: 'This email already has a GameCore account. Sign in with your password, then connect Google in My Profile.',
    unavailable: 'Google sign-in is unavailable for this account.',
    link_failed: 'Could not connect Google. Use the Google account with your GameCore email address.',
    linked: 'Google is connected to your account.',
};

export function AccountForm({ register, session }) {
    const [busy, setBusy] = useState(false);
    const [fields, setFields] = useState({});
    const [error, setError] = useState('');
    const title = register ? 'Create an account' : 'Welcome back';
    const action = register ? 'Sign Up' : 'Sign In';
    const params = new URLSearchParams(window.location.search);
    const next = params.get('next');
    const buy = params.get('buy');
    const auction = params.get('auction');
    const auctionId = /^[1-9]\d*$/.test(auction ?? '') ? auction : null;
    const direct = next === 'checkout' && /^[1-9]\d*$/.test(buy ?? '');
    const auctionCheckout = next === 'checkout' && auctionId;
    const auctionDetails = next === 'auction' && auctionId;
    const destination = auctionCheckout ? 'checkout?auction=' + auctionId : auctionDetails ? 'auctions/' + auctionId
        : direct ? 'checkout?buy=' + buy : next === 'checkout' || next === 'cart' ? next : '';
    const authQuery = destination ? '?' + new URLSearchParams(auctionCheckout || auctionDetails
        ? { next, auction: auctionId } : direct ? { next, buy } : { next }) : '';

    const googleQuery = new URLSearchParams(authQuery);
    if (register) googleQuery.set('register', '1');
    const status = params.get('google');
    const googleMessage = Object.hasOwn(googleFeedback, status) ? googleFeedback[status] : null;

    async function submit(event) {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const errors = {};
        if (register) {
            const first = data.get('first_name').trim();
            const last = data.get('last_name').trim();
            if (!first) errors.first_name = ['Enter your first name.'];
            if (!last) errors.last_name = ['Enter your last name.'];
            if (first && last && [...first, ' ', ...last].length > 80) {
                errors.last_name = ['Use up to 80 characters for both names combined.'];
            }
        }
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
            window.location.assign(shop(destination));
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
        <div className="store-auth-content">
            <h1>{title}</h1>
            <p>{register ? 'Track orders and manage your purchases.' : 'Sign in to your GameCore account.'}</p>
            {session === 'signed-in' ? <Button href={shop(destination || 'profile')}>{destination ? auctionDetails ? 'Back to auction' : 'Continue to Checkout' : 'Go to My Profile'}</Button> :
                <form className={register ? "store-register-form" : undefined} onSubmit={submit} noValidate>
                    {register && <div className="store-name-row">
                        <Field icon="person" name="first_name" label="First Name" placeholder="First name" autoComplete="given-name"
                            maxLength={78} required error={fields.first_name?.[0]} />
                        <Field icon="person" name="last_name" label="Last Name" placeholder="Last name" autoComplete="family-name"
                            maxLength={78} required error={fields.last_name?.[0]} />
                    </div>}
                    <Field icon="envelope" name="email" label="Email Address" type="email" placeholder="Enter your email" autoComplete="username"
                        maxLength={254} required error={fields.email?.[0]} />
                    <Field icon="lock" name="password" label="Password" type="password" placeholder={register ? 'Create a password' : 'Enter your password'}
                        autoComplete={register ? 'new-password' : 'current-password'} maxLength={register ? 72 : 255}
                        required hint={register ? 'Use at least 8 characters, including a number.' : undefined} error={fields.password?.[0]} />
                    {register ? <Field icon="shield-check" name="password_confirmation" label="Confirm Password" type="password" placeholder="Confirm your password"
                        autoComplete="new-password" maxLength={72} required error={fields.password_confirmation?.[0]} />
                        : <label className="store-remember"><input type="checkbox" name="remember" value="1" /> Remember me</label>}
                    {error && <p role="alert" className="store-error">{error}</p>}
                    <Button type="submit" disabled={busy || session === 'loading'}>
                        <Icon name={register ? 'person-plus' : 'box-arrow-in-right'} /> {busy ? 'Please wait…' : action}</Button>
                </form>}
            {session !== 'signed-in' && <div className="store-google-signin">
                <Button variant="outline" href={'/api/store/auth/google?' + googleQuery}>
                    <Icon name="google" /> Continue with Google
                </Button>
                {googleMessage && <p role="status">{googleMessage}</p>}
            </div>}
            {session !== 'signed-in' && <p className="store-auth-switch">{register ? 'Already have an account? ' : 'New to GameCore? '}
                <a href={shop((register ? 'login' : 'register') + authQuery)}>{register ? 'Sign In' : 'Sign Up'}</a></p>}
        </div>
    </section>;
}

const accountSections = [
    ['profile', 'Profile', 'person'],
    ['orders', 'Orders', 'receipt'],
    ['bids', 'My Bids', 'clock'],
];

export function CustomerProfile({ session, cart }) {
    return <div className="customer-account">
        <h1>My Profile</h1>
        {session === 'loading' && <p role="status">Checking your session…</p>}
        {session === 'unavailable' && <EmptyState title="Account unavailable">Your session could not be verified. Try refreshing the page.</EmptyState>}
        {session === 'guest' && <EmptyState title="Sign in to view your account" action={<Button href={shop('login')}>Sign In</Button>} />}
        {session === 'signed-in' && <SignedInAccount cart={cart} />}
    </div>;
}

function SignedInAccount({ cart }) {
    const [customer, setCustomer] = useState(null);
    const [error, setError] = useState('');
    const [section, setSection] = useState(() => {
        const requested = new URLSearchParams(window.location.search).get('section');
        return accountSections.some(([value]) => value === requested) ? requested : 'profile';
    });

    useEffect(() => {
        const controller = new AbortController();
        storeRequest('session', { signal: controller.signal }).then(({ customer }) => {
            if (customer) setCustomer(customer);
            else setError('Your session has ended. Sign in again to manage your account.');
        }).catch(failure => { if (!controller.signal.aborted) setError(failure.message); });
        return () => controller.abort();
    }, []);

    const initials = customer?.name.trim().split(/\s+/).slice(0, 2).map(word => [...word][0]).join('').toLocaleUpperCase();

    return <div className="customer-account-layout">
        <aside className="store-panel customer-account-sidebar">
            <div className="customer-account-identity">
                <span aria-hidden="true">{initials || <Icon name="person" />}</span>
                <strong>{customer?.name || 'My Account'}</strong>
            </div>
            <nav aria-label="Account sections">
                {accountSections.map(([value, label, icon]) => (
                    <button key={value} type="button" aria-pressed={section === value} aria-controls="account-content"
                        onClick={() => setSection(value)}><Icon name={icon} />{label}</button>
                ))}
            </nav>
            <div className="customer-account-actions">
                <Button href={shop('cart')} variant="outline">View Cart ({cart.count})</Button>
                <SignOut />
            </div>
        </aside>
        <section id="account-content" className="store-panel customer-account-panel" aria-labelledby="account-panel-title">
            <h2 id="account-panel-title">{section === 'profile' ? 'Personal Information' : section === 'orders' ? 'Order History' : 'My Bids'}</h2>
            <div hidden={section !== 'profile'}>
                {error && <p role="alert" className="store-error">{error}</p>}
                {!customer && !error && <p role="status">Loading profile…</p>}
                {customer && <>
                    <ProfileDetails customer={customer} onSaved={setCustomer} />
                    <GoogleConnection connected={customer.google_connected} />
                </>}
            </div>
            {section !== 'profile' && <AccountHistory key={section} section={section} />}
        </section>
    </div>;
}

function GoogleConnection({ connected }) {
    const status = new URLSearchParams(window.location.search).get('google');
    return <div className="store-google-signin">
        {connected ? <p><Icon name="google" /> Google connected</p>
            : <Button href="/api/store/auth/google?link=1" variant="outline"><Icon name="google" /> Connect Google</Button>}
        {Object.hasOwn(googleFeedback, status) && <p role="status">{googleFeedback[status]}</p>}
    </div>;
}

function ProfileDetails({ customer, onSaved }) {
    const [values, setValues] = useState({ name: customer.name, email: customer.email });
    const [fields, setFields] = useState({});
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const changed = values.name !== customer.name || values.email !== customer.email;

    function change(event) {
        const { name, value } = event.target;
        setValues(previous => ({ ...previous, [name]: value }));
        setFields(previous => ({ ...previous, [name]: undefined }));
        setMessage('');
    }

    async function save(event) {
        event.preventDefault();
        if (busy || !changed) return;
        const form = event.currentTarget;
        setBusy(true);
        setMessage('');
        setError('');
        setFields({});
        try {
            const { data } = await storeRequest('profile', { method: 'PATCH', data: values });
            onSaved(data);
            setValues({ name: data.name, email: data.email });
            setMessage('Profile updated.');
        } catch (failure) {
            const errors = failure.fields ?? {};
            setFields(errors);
            if (errors.name || errors.email) {
                form.elements.namedItem(errors.name ? 'name' : 'email').focus();
            } else setError(failure.message);
        } finally {
            setBusy(false);
        }
    }

    return <form className="customer-profile-form" onSubmit={save} aria-busy={busy}>
        <Field name="name" label="Full name" value={values.name} onChange={change}
            readOnly={busy} required minLength={2} maxLength={80} autoComplete="name" error={fields.name?.[0]} />
        <Field name="email" label="Email address" type="email" value={values.email} onChange={change}
            readOnly={busy} required maxLength={254} autoComplete="email" error={fields.email?.[0]} />
        <Button type="submit" disabled={busy || !changed}>{busy ? 'Saving…' : 'Save Changes'}</Button>
        {error && <p role="alert" className="store-error">{error}</p>}
        <p role="status" hidden={!message}>{message}</p>
    </form>;
}

const orderDate = new Intl.DateTimeFormat('en-JO', { dateStyle: 'medium' });
const paymentDeadline = new Intl.DateTimeFormat('en-JO', { dateStyle: 'medium', timeStyle: 'short' });

function AccountHistory({ section }) {
    const [history, setHistory] = useState(null);
    const [page, setPage] = useState(1);
    const [error, setError] = useState('');
    const isOrders = section === 'orders';

    const hasPendingAuctions = isOrders && history?.data.some(record => record.auction_id && record.status === 'awaiting_payment');

    useEffect(() => {
        const controller = new AbortController();
        storeRequest(isOrders ? 'orders?page=' + page : 'bids', { signal: controller.signal })
            .then(({ data }) => setHistory(isOrders ? data : { data }))
            .catch(failure => { if (!controller.signal.aborted) setError(failure.message); });
        return () => controller.abort();
    }, [isOrders, page]);

    useEffect(() => {
        if (!hasPendingAuctions) return;
        const controller = new AbortController();
        const timer = setInterval(() => {
            storeRequest('orders?page=' + page, { signal: controller.signal })
                .then(({ data }) => { if (!controller.signal.aborted) setHistory(data); })
                .catch(() => {});
        }, 5000);
        return () => { controller.abort(); clearInterval(timer); };
    }, [hasPendingAuctions, page]);

    function goToPage(next) {
        setError('');
        setHistory(null);
        setPage(next);
    }

    if (error) return <p role="alert" className="store-error">{error}</p>;
    if (!history) return <p role="status">{isOrders ? 'Loading orders…' : 'Loading bids…'}</p>;
    if (!history.data.length) return <EmptyState title={isOrders ? 'No orders yet' : 'No bids yet'}
        action={<Button href={shop(isOrders ? 'catalog' : 'auctions')}>{isOrders ? 'Browse Products' : 'Browse Auctions'}</Button>} />;

    return <>
        <ul className="customer-history">
            {history.data.map(record => (
                <li key={record.id}>
                    <div>
                        {isOrders ? <strong>{record.auction_id ? 'Auction order' : 'Order'} #GC-{record.id}</strong> :
                            <a href={shop('auctions/' + encodeURIComponent(record.id))}>{record.name}</a>}
                        {isOrders && record.created_at && <time dateTime={record.created_at}>{orderDate.format(new Date(record.created_at))}</time>}
                    </div>
                    <strong>{money(isOrders ? record.total : record.amount)}</strong>
                    <div className="customer-auction-actions">
                        <span className="customer-history-status">{isOrders && record.auction_id && record.payment_status === 'paid'
                            ? 'Paid · ' + record.status.replaceAll('_', ' ') : record.status.replaceAll('_', ' ')}</span>
                        {!isOrders && record.payment_status === 'due' && <>
                            <Button href={shop('checkout?auction=' + record.id)}>Pay for auction</Button>
                            <small>Pay by <time dateTime={record.payment_due_at}>{paymentDeadline.format(new Date(record.payment_due_at))}</time></small>
                        </>}
                        {isOrders && record.auction_id && record.status === 'awaiting_payment' && <Button variant="outline" href={shop('auctions/' + record.auction_id)}>View auction</Button>}
                    </div>
                </li>
            ))}
        </ul>
        {isOrders && history.last_page > 1 && <nav className="customer-history-pages" aria-label="Order pages">
            <Button variant="outline" disabled={page === 1} onClick={() => goToPage(page - 1)}>Previous</Button>
            <span>Page {page} of {history.last_page}</span>
            <Button variant="outline" disabled={page === history.last_page} onClick={() => goToPage(page + 1)}>Next</Button>
        </nav>}
    </>;
}
