import React, { useState } from 'react';
import { money, discount } from './storefrontData.js';

export function Icon({ name }) {
    return <i className={'bi bi-' + name} aria-hidden="true" />;
}

export function Button({ href, children, variant = 'primary', className = '', ...props }) {
    const classes = `store-button store-button--${variant} ${className}`;
    return href
        ? <a href={href} className={classes} {...props}>{children}</a>
        : <button type="button" className={classes} {...props}>{children}</button>;
}

export function BackLink({ href, children }) {
    return <Button href={href} variant="outline" className="store-back-link">
        <Icon name="arrow-left" /> {children}
    </Button>;
}

export function Pagination({ page, pageCount, onPageChange, label }) {
    if (pageCount <= 1) return null;

    return <nav className="store-pagination" aria-label={label}>
        {Array.from({ length: pageCount }, (_, index) => {
            const number = index + 1;
            const current = number === page;
            return <Button key={number} variant={current ? 'primary' : 'outline'}
                aria-label={'Page ' + number} aria-current={current ? 'page' : undefined}
                onClick={() => onPageChange(number)}>{number}</Button>;
        })}
    </nav>;
}

export function EmptyState({ title, children, icon, action }) {
    return <div className="store-panel store-empty">
        {icon && <span className="store-icon-tile"><Icon name={icon} /></span>}
        <h2>{title}</h2>
        {children && <p>{children}</p>}
        {action}
    </div>;
}

export function CatalogStatus({ catalog, children }) {
    if (catalog.loading) return <p role="status">Loading products…</p>;
    if (catalog.error) return <EmptyState title="Catalog unavailable" action={<Button onClick={catalog.retry}>Retry</Button>}>
        {catalog.error}
    </EmptyState>;
    return children;
}

export function ProductImage({ product }) {
    const [failed, setFailed] = useState(false);
    return product.image && !failed
        ? <img src={product.image} alt={product.name} onError={() => setFailed(true)} />
        : <span className="store-image-fallback" role="img" aria-label="Product image unavailable"><Icon name="image" /></span>;
}

export function Price({ product }) {
    return <span className="store-price">
        <strong>{money(product.price)}</strong>
        {discount(product) > 0 && <del>{money(product.originalPrice)}</del>}
    </span>;
}

export function Quantity({ value, min = 1, max, onChange, label }) {
    return <div className="store-quantity" role="group" aria-label={label}>
        <button aria-label={'Decrease ' + label} type="button" disabled={value <= min} onClick={() => onChange(value - 1)}><Icon name="dash" /></button>
        <output aria-live="polite">{value}</output>
        <button aria-label={'Increase ' + label} type="button" disabled={value >= max} onClick={() => onChange(value + 1)}><Icon name="plus" /></button>
    </div>;
}
