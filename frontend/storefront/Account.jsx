import React, { useEffect, useRef, useState } from 'react';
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
    existing: 'This email already has a GameCore account. Sign in with your email and password.',
    unavailable: 'Google sign-in is unavailable for this account.',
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

export function CustomerProfile({ session }) {
    return <div className="customer-account">
        <h1>My Profile</h1>
        {session === 'loading' && <p role="status">Checking your session…</p>}
        {session === 'unavailable' && <EmptyState title="Account unavailable">Your session could not be verified. Try refreshing the page.</EmptyState>}
        {session === 'guest' && <EmptyState title="Sign in to view your account" action={<Button href={shop('login')}>Sign In</Button>} />}
        {session === 'signed-in' && <SignedInAccount />}
    </div>;
}

function SignedInAccount() {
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
                <span aria-hidden="true">{customer?.photo ? <img src={customer.photo} alt="" /> : initials || <Icon name="person" />}</span>
                <strong>{customer?.name || 'My Account'}</strong>
            </div>
            <nav aria-label="Account sections">
                {accountSections.map(([value, label, icon]) => (
                    <button key={value} type="button" aria-pressed={section === value} aria-controls="account-content"
                        onClick={() => setSection(value)}><Icon name={icon} />{label}</button>
                ))}
            </nav>
            <div className="customer-account-actions">
                <SignOut />
            </div>
        </aside>
        <section id="account-content" className="store-panel customer-account-panel" aria-labelledby="account-panel-title">
            <h2 id="account-panel-title">{section === 'profile' ? 'Personal Information' : section === 'orders' ? 'Order History' : 'My Bids'}</h2>
            <div hidden={section !== 'profile'}>
                {error && <p role="alert" className="store-error">{error}</p>}
                {!customer && !error && <p role="status">Loading profile…</p>}
                {customer && <ProfileDetails initials={initials} customer={customer} onSaved={setCustomer} />}
            </div>
            {section !== 'profile' && <AccountHistory key={section} section={section} />}
        </section>
    </div>;
}

function profileValues(customer) {
    const [, first_name = '', last_name = ''] = customer.name.trim().match(/^(\S+)\s*([\s\S]*)$/) ?? [];
    return { first_name, last_name, email: customer.email };
}

function ProfileDetails({ customer, onSaved, initials }) {
    const picker = useRef(null);
    const [photo, setPhoto] = useState(null);
    const [remove, setRemove] = useState(false);
    const preview = photo?.url || (!remove && customer.photo);
    useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

    function choosePhoto(event) {
        const file = event.target.files[0];
        event.target.value = '';
        if (!file) return;
        setMessage('');
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2097152) {
            setError('Choose a JPG, PNG or WebP image up to 2 MB.');
            return;
        }
        setError('');
        setRemove(false);
        setPhoto({ file, url: URL.createObjectURL(file) });
    }

    function reset() {
        setValues(profileValues(customer));
        setPhoto(null);
        setRemove(false);
        setFields({});
        setError('');
        setMessage('');
    }

    const saved = profileValues(customer);
    const [values, setValues] = useState(() => saved);
    const [fields, setFields] = useState({});
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const nameChanged = values.first_name !== saved.first_name || values.last_name !== saved.last_name;
    const changed = Boolean(photo) || remove || nameChanged || values.email !== customer.email;

    function change(event) {
        const { name, value } = event.target;
        setValues(previous => ({ ...previous, [name]: value }));
        setFields(previous => ({ ...previous, [name]: undefined }));
        if (name === 'first_name' || name === 'last_name') {
            setFields(previous => ({ ...previous, first_name: undefined }));
        }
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
            const body = new FormData(form);
            body.delete('first_name');
            body.delete('last_name');
            const name = [values.first_name.trim(), values.last_name.trim()].filter(Boolean).join(' ');
            body.set('name', nameChanged ? name : customer.name);
            body.set('_method', 'PATCH');
            if (photo) body.set('photo', photo.file);
            if (remove) body.set('remove_photo', '1');
            const { data } = await storeRequest('profile', { method: 'POST', data: body });
            setPhoto(null);
            setRemove(false);
            onSaved(data);
            setValues(profileValues(data));
            setMessage('Profile updated.');
        } catch (failure) {
            const errors = failure.fields ?? {};
            setFields({ ...errors, first_name: errors.name });
            if (errors.name || errors.email) {
                form.elements.namedItem(errors.name ? 'first_name' : 'email').focus();
            } else setError(errors.photo?.[0] || failure.message);
        } finally {
            setBusy(false);
        }
    }

    return <form className="customer-profile-form" onSubmit={save} aria-busy={busy}>
        <div className="profile-photo">
            <span className="profile-preview" aria-hidden="true">{preview ? <img src={preview} alt="" /> : initials}</span>
            <div>
                <strong>Profile photo</strong>
                <p>JPG, PNG or WebP · Up to 2 MB</p>
                <input hidden ref={picker} type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto} />
                <div className="profile-actions">
                    <Button variant="outline" disabled={busy} onClick={() => picker.current.click()}>
                        <Icon name="camera" /> {preview ? 'Change photo' : 'Upload photo'}
                    </Button>
                    {preview && <button className="store-text-button" type="button" disabled={busy}
                        onClick={() => { setPhoto(null); setRemove(Boolean(customer.photo)); setMessage(''); setError(''); }}>
                        <Icon name="trash3" /> Remove
                    </button>}
                </div>
            </div>
        </div>
        <div className="profile-fields">
            <Field icon="person" name="first_name" label="First name" value={values.first_name} onChange={change}
                readOnly={busy} required maxLength={80} autoComplete="given-name" error={fields.first_name?.[0]} />
            <Field icon="person" name="last_name" label="Last name" value={values.last_name} onChange={change}
                readOnly={busy} maxLength={80} autoComplete="family-name" />
            <Field icon="envelope" name="email" label="Email address" type="email" value={values.email} onChange={change}
                readOnly={busy} required maxLength={254} autoComplete="email" error={fields.email?.[0]} />
        </div>
        <div className="profile-actions">
            <Button type="submit" disabled={busy || !changed}><Icon name="check2" /> {busy ? 'Saving…' : 'Save changes'}</Button>
            {changed && <Button variant="outline" disabled={busy} onClick={reset}>Cancel</Button>}
        </div>
        {error && <p role="alert" className="store-error">{error}</p>}
        <p role="status" hidden={!message}>{message}</p>
    </form>;
}

const orderDate = new Intl.DateTimeFormat('en-JO', { dateStyle: 'medium' });
const paymentDeadline = new Intl.DateTimeFormat('en-JO', { dateStyle: 'medium', timeStyle: 'short' });

function CustomerOrder({ order }) {
    const paid = order.payment_status === 'paid';
    const payment = paid ? 'Paid' : order.payment_status === 'failed' ? 'Payment failed'
        : order.payment_status === 'pending' ? (order.payment_method === 'cod' ? 'Cash on delivery' : 'Awaiting payment')
            : order.payment_status.replaceAll('_', ' ');
    const shipping = { awaiting_payment: 'Not shipped', pending: 'Awaiting processing', awaiting_pickup: 'Awaiting pickup' }[order.status]
        ?? order.status.replaceAll('_', ' ');

    return <li className="customer-order">
        <div className="customer-order-heading">
            <div>
                <h3>{order.auction_id ? 'Auction order' : 'Order'} #GC-{order.id}</h3>
                {order.created_at && <time dateTime={order.created_at}>{orderDate.format(new Date(order.created_at))}</time>}
            </div>
            <div className="customer-order-total"><span>Total</span><strong>{money(order.total)}</strong></div>
        </div>
        <dl className="customer-order-statuses">
            <div><dt>Payment</dt><dd><span className={'customer-history-status' + (paid ? ' is-paid' : '')}>{payment}</span></dd></div>
            <div><dt>Shipping</dt><dd><span className="customer-history-status">{shipping}</span></dd></div>
        </dl>
        {order.items?.length ? <ul className="customer-order-products" aria-label="Products">
            {order.items.map(item => <li key={item.id}>
                <span>{item.product_name} <small>× {item.quantity}</small></span>
                <strong>{money(Number(item.unit_price) * item.quantity)}</strong>
            </li>)}
        </ul> : <p className="customer-order-muted">Product details are unavailable.</p>}
        <details className="customer-order-details">
            <summary>Order details &amp; tracking <Icon name="chevron-down" /></summary>
            <div className="customer-order-detail-body">
                <dl className="customer-order-breakdown">
                    <div><dt>Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
                    <div><dt>Delivery</dt><dd>{money(order.shipping_fee)}</dd></div>
                    <div><dt>Tracking number</dt><dd>{order.tracking_number || 'Not available yet'}</dd></div>
                </dl>
                {!!order.status_history?.length && <div className="customer-order-timeline">
                    <h4>Status history</h4>
                    <ol>{order.status_history.map(event => <li key={event.id}>
                        <span>{event.status.replaceAll('_', ' ')}</span>
                        {event.created_at && <time dateTime={event.created_at}>{paymentDeadline.format(new Date(event.created_at))}</time>}
                    </li>)}</ol>
                </div>}
                {order.auction_id && order.status === 'awaiting_payment' &&
                    <Button variant="outline" href={shop('auctions/' + order.auction_id)}>View auction</Button>}
            </div>
        </details>
    </li>;
}

async function loadOrders(page, signal) {
    const path = 'orders?page=' + page;
    const { data } = await storeRequest(path, { signal });
    const orderIds = data.data.filter(order => order.status === 'awaiting_payment'
        && order.payment_method === 'stripe' && !order.auction_id).map(order => order.id);
    if (!orderIds.length) return data;

    const confirmation = await storeRequest('checkout/confirm', {
        method: 'POST', data: { order_ids: orderIds }, signal,
    }).catch(() => null);
    return confirmation?.data.confirmed.length ? (await storeRequest(path, { signal })).data : data;
}

function AccountHistory({ section }) {
    const [history, setHistory] = useState(null);
    const [page, setPage] = useState(1);
    const [error, setError] = useState('');
    const isOrders = section === 'orders';
    const checkoutSession = isOrders ? new URLSearchParams(window.location.search).get('checkout_session') : null;
    const hasPendingPayments = isOrders && history?.data.some(record => record.status === 'awaiting_payment');

    useEffect(() => {
        const controller = new AbortController();
        const confirmPayment = checkoutSession
            ? storeRequest('checkout/confirm', { method: 'POST', data: { session_id: checkoutSession }, signal: controller.signal }).catch(() => {})
            : Promise.resolve();
        confirmPayment.then(async () => isOrders ? loadOrders(page, controller.signal)
            : { data: (await storeRequest('bids', { signal: controller.signal })).data })
            .then(result => { if (!controller.signal.aborted) setHistory(result); })
            .catch(failure => { if (!controller.signal.aborted) setError(failure.message); });
        return () => controller.abort();
    }, [isOrders, page, checkoutSession]);

    useEffect(() => {
        if (!isOrders) return;
        const controller = new AbortController();
        const timer = setInterval(() => {
            if (document.visibilityState === 'hidden') return;
            loadOrders(page, controller.signal)
                .then(result => { if (!controller.signal.aborted) setHistory(result); })
                .catch(() => {});
        }, hasPendingPayments ? 5000 : 15000);
        return () => { controller.abort(); clearInterval(timer); };
    }, [isOrders, hasPendingPayments, page]);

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
        {isOrders ? <ul className="customer-orders">
            {history.data.map(order => <CustomerOrder key={order.id} order={order} />)}
        </ul> : <ul className="customer-history">
            {history.data.map(record => (
                <li key={record.id}>
                    <div>
                        <a href={shop('auctions/' + encodeURIComponent(record.id))}>{record.name}</a>
                    </div>
                    <strong>{money(record.amount)}</strong>
                    <div className="customer-auction-actions">
                        <span className="customer-history-status">{record.status.replaceAll('_', ' ')}</span>
                        {record.payment_status === 'due' && <>
                            <Button href={shop('checkout?auction=' + record.id)}>Pay for auction</Button>
                            <small>Pay by <time dateTime={record.payment_due_at}>{paymentDeadline.format(new Date(record.payment_due_at))}</time></small>
                        </>}
                    </div>
                </li>
            ))}
        </ul>}
        {isOrders && history.last_page > 1 && <nav className="customer-history-pages" aria-label="Order pages">
            <Button variant="outline" disabled={page === 1} onClick={() => goToPage(page - 1)}>Previous</Button>
            <span>Page {page} of {history.last_page}</span>
            <Button variant="outline" disabled={page === history.last_page} onClick={() => goToPage(page + 1)}>Next</Button>
        </nav>}
    </>;
}
