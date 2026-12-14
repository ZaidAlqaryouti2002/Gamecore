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

// Normalized insets (top, right, bottom, left) for whitespace baked into retail scans.
const ps5Insets = [4.9, 10.8, 6.6, 9.6];
const switchInsets = [0.6, 19.5, 0.6, 20];
const coverInsets = new Map([
    ['catalog-returnal.jpg', ps5Insets],
    ['catalog-sm2.jpg', ps5Insets],
    ['catalog-lbp3.jpg', [0, 10, 0, 10]],
    ['catalog-spyro.jpg', [0, 11.5, 0, 11.5]],
    ['catalog-luigi.jpg', switchInsets],
    ['catalog-astro.jpg', ps5Insets],
    ['catalog-gt7.jpg', ps5Insets],
    ['catalog-rift.jpg', ps5Insets],
    ['demo-gta-vi.jpg', [0.2, 5.9, 0.8, 4.2]],
    ['catalog-mk8.jpg', switchInsets],
    ['catalog-odyssey.jpg', switchInsets],
    ['catalog-fh5.jpg', [2.6, 3.5, 2.9, 3.6]],
    ['catalog-minecraft.jpg', [0, 11.5, 0, 11.5]],
]);

export function ProductImage({ product, fitArtwork = false }) {
    const [ratio, setRatio] = useState(null);
    const [failed, setFailed] = useState(false);
    if (fitArtwork && product.category === 'games' && product.image && !failed) {
        const file = product.image.split('?')[0].split('/').pop();
        const [top, right, bottom, left] = coverInsets.get(file) ?? [0, 0, 0, 0];
        const width = 100 - left - right;
        const height = 100 - top - bottom;
        return <span className="store-game-art" style={{ '--art-ratio': ratio ?? 1 }}>
            <img src={product.image} alt={product.name}
                onLoad={({ currentTarget: img }) => setRatio(img.naturalWidth * width / (img.naturalHeight * height))}
                onError={() => setFailed(true)}
                style={{ width: 10000 / width + '%', left: -100 * left / width + '%', top: -100 * top / height + '%' }} />
        </span>;
    }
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
