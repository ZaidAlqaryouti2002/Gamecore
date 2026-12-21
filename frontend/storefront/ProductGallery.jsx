import React, { useRef, useState } from 'react';
import { Icon, ProductImage } from './StoreControls.jsx';
import catalog from './productGallery.json';
import credits from './gallery/sources.txt?url';
import './ProductGallery.css';

const assets = import.meta.glob('./gallery/*.{jpg,png}', { eager: true, import: 'default' });
const captions = {
    'catalog-gcpad-1.jpg': 'Controller layout in an alternate color',
    'catalog-move-2.png': 'Model comparison',
    'catalog-move-3.jpg': 'Model comparison',
};

export function viewsFor(product) {
    const file = product.image?.split('?')[0].split('/').pop();
    const views = (product.images?.length ? product.images : [product.image]).map(src => ({ src }));
    if (product.mediaManaged) return views;
    for (const name of catalog[file] ?? []) {
        views.push({ src: assets['./gallery/' + name], caption: captions[name] });
    }
    if (file === 'showcase-relay-dock.jpg') {
        for (const side of ['left', 'right']) {
            views.push({ src: product.image, side, caption: 'Close-up · ' + side + ' side' });
        }
    }
    return views;
}

export default function ProductGallery({ product }) {
    const views = viewsFor(product);
    const [index, select] = useState(() => Math.max(0, views.findIndex(view => view.src === product.image)));
    const dialog = useRef(null);
    const current = views[index] ?? views[0];
    const showingCover = !current.side && current.src === product.image;
    const count = views.length;
    const move = step => select(i => (i + step + count) % count);
    const label = i => product.name + ' · ' + (i + 1) + ' of ' + count;
    const photo = (view, alt) => <span className="gallery-photo">
        <img src={view.src} alt={alt} style={view.side ? { transform: 'scale(1.8)', transformOrigin: view.side } : undefined} />
    </span>;

    if (count === 1) return <div className="store-panel store-detail-image">
        <ProductImage fitArtwork product={product} />
    </div>;

    const controls = <>
        {[-1, 1].map(step => <button key={step} type="button"
            className={'gallery-control ' + (step < 0 ? 'gallery-prev' : 'gallery-next')}
            aria-label={step < 0 ? 'Previous image' : 'Next image'} onClick={() => move(step)}>
            <Icon name={step < 0 ? 'chevron-left' : 'chevron-right'} />
        </button>)}
        <span className="gallery-counter" role="status">{current.caption && current.caption + ' · '}{index + 1} / {count}</span>
    </>;

    return <section className="product-gallery" aria-label="Product images" onKeyDown={event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            move(event.key === 'ArrowLeft' ? -1 : 1);
        }
    }}>
        <div className={'store-panel store-detail-image' + (showingCover ? '' : ' gallery-secondary')}>
            {showingCover ? <ProductImage fitArtwork product={product} /> : photo(current, label(index))}
            <button type="button" className="gallery-control gallery-expand" aria-label="Enlarge image"
                onClick={() => dialog.current.showModal()}><Icon name="arrows-fullscreen" /></button>
            {controls}
        </div>
        <div className="gallery-thumbs">
            {views.map((view, i) => <button key={i} type="button" aria-label={label(i)}
                aria-pressed={i === index} onClick={() => select(i)}>{photo(view, '')}</button>)}
        </div>
        <dialog ref={dialog} className="gallery-dialog" aria-label={product.name}>
            {photo(current, label(index))}
            <button type="button" className="gallery-control gallery-expand" aria-label="Close gallery"
                onClick={() => dialog.current.close()}><Icon name="x-lg" /></button>
            {controls}
            {!current.side && <a href={credits} target="_blank" rel="noreferrer">Image credits</a>}
        </dialog>
    </section>;
}
