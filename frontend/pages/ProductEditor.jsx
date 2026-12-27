import React, { useEffect, useRef, useState } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import NumberInput from '../components/NumberInput.jsx';
import AdminRecordPicker from '../components/AdminRecordPicker.jsx';
import { adminRequest } from '../adminRequest.js';
import ProductGallery from '../storefront/ProductGallery.jsx';
import { Price } from '../storefront/StoreControls.jsx';
import '../storefront/storefront.css';
import tables from '../admin-tables.json';

const [, , , , , fields] = tables.products;

function ProductFields({ product, categories, brands, names }) {
    const [highlights, setHighlights] = useState('');
    const [generating, setGenerating] = useState(false);
    const [descriptionError, setDescriptionError] = useState('');

    async function generateDescription(event) {
        const form = event.currentTarget.form;
        const name = form.elements.namedItem('name');
        const description = form.elements.namedItem('description');

        if (!name.value.trim()) {
            setDescriptionError('Enter the product name first.');
            name.focus();
            return;
        }
        if (description.value.trim() && !window.confirm('Replace the current description?')) return;

        const previousDescription = description.value;
        setGenerating(true);
        setDescriptionError('');
        try {
            const result = await adminRequest('products/generate-description', {
                method: 'POST',
                data: {
                    name: name.value.trim(),
                    highlights: highlights.trim() || null,
                    category: form.elements.namedItem('category_id').selectedOptions[0]?.value
                        ? form.elements.namedItem('category_id').selectedOptions[0].text : null,
                    brand: brands.find(brand => String(brand.id) === form.elements.namedItem('brand_id').value)?.name ?? null,
                    platform: form.elements.namedItem('platform').value.trim() || null,
                },
            });
            if (!result?.description?.trim()) throw new Error('No description was returned.');
            if (description.value === previousDescription) description.value = result.description;
        } catch (error) {
            setDescriptionError(error.message);
        } finally {
            setGenerating(false);
        }
    }

    return fields.filter(([name]) => names.includes(name)).map(([name, label, type]) => {
        const value = product?.[name] ?? (name === 'stock' ? 0 : '');
        const required = !type?.startsWith('optional');
        let control;
        if (name === 'brand') {
            const noBrand = { id: '', name: 'No brand' };
            const current = product?.brand_id != null
                ? brands.find(brand => String(brand.id) === String(product.brand_id))
                : brands.find(brand => brand.name === product?.brand);
            return <AdminRecordPicker key={name} label={label} name="brand_id" items={brands}
                initialItem={current ?? null} emptyChoice={noBrand} triggerPlaceholder="Choose brand"
                placeholder="Search brands…" emptyMessage="No brands available." />;
        }
        if (type === 'categories') {
            control = <select name={name} defaultValue={value} required><option value="">Choose category</option>
                {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>;
        } else if (type === 'boolean') {
            control = <select name={name} defaultValue={product && !Number(product.is_active) ? '0' : '1'}>
                <option value="1">Yes</option><option value="0">No</option>
            </select>;
        } else if (type === 'textarea') {
            return <div key={name} className="management-items" style={{ gridColumn: '1 / -1' }}>
                <label>{label}<textarea name={name} defaultValue={value} required maxLength={10000} /></label>
                <label htmlFor="description-highlights">Product highlights (optional)
                    <textarea id="description-highlights" value={highlights} maxLength={1200}
                        placeholder="Example: 1 TB SSD, disc edition, one controller included"
                        onChange={event => setHighlights(event.target.value)} />
                </label>
                <button type="button" className="management-primary" disabled={generating} onClick={generateDescription}>
                    <i className="bi bi-stars" aria-hidden="true" />{' '}
                    {generating ? 'Generating...' : 'Generate description'}
                </button>
                {descriptionError && <p className="management-error" role="alert">{descriptionError}</p>}
            </div>;
        } else {
            const number = type === 'number' || type?.endsWith('money');
            control = <NumberInput name={name} defaultValue={value} type={number ? 'number' : 'text'} required={required}
                min={number ? 0 : undefined} step={type?.endsWith('money') ? '0.01' : undefined} maxLength={number ? undefined : 255} />;
        }
        return <label key={name}>{label}{control}</label>;
    });
}


const allowedImages = new Set(['image/jpeg', 'image/png', 'image/webp']);
const megabyte = 1024 * 1024;

function ProductMedia({ photos, cover, onFiles, onMove, onRemove, onCover }) {
    return <section className="management-card product-editor-section" aria-labelledby="media-title">
        <h2 id="media-title">Images</h2>
        <label className="product-image-upload">
            Add images
            <input type="file" multiple accept="image/jpeg,image/png,image/webp"
                onChange={event => {
                    onFiles(Array.from(event.target.files));
                    event.target.value = '';
                }} />
        </label>
        <p>Up to 12 JPG, PNG or WebP images. New uploads can total up to 7 MB per save.</p>
        {photos.length > 0 && <ol className="product-editor-images">
            {photos.map((photo, index) => <li key={photo.key}>
                <img src={photo.url} alt={'Product photo ' + (index + 1)} />
                <div className="product-image-actions">
                    <button type="button" aria-pressed={photo.key === cover} onClick={() => onCover(photo.key)}>
                        {photo.key === cover ? 'Cover' : 'Set cover'}
                    </button>
                    <button type="button" aria-label={'Move image ' + (index + 1) + ' earlier'}
                        disabled={index === 0} onClick={() => onMove(index, -1)}><i className="bi bi-arrow-left" aria-hidden="true" /></button>
                    <button type="button" aria-label={'Move image ' + (index + 1) + ' later'}
                        disabled={index === photos.length - 1} onClick={() => onMove(index, 1)}><i className="bi bi-arrow-right" aria-hidden="true" /></button>
                    <button type="button" aria-label={'Remove image ' + (index + 1)}
                        onClick={() => onRemove(photo.key)}><i className="bi bi-trash3" aria-hidden="true" /></button>
                </div>
            </li>)}
        </ol>}
    </section>;
}

function Preview({ data, returnToEditor, light }) {
    return <section aria-labelledby="preview-title">
        <div className="product-preview-header">
            <div><h2 id="preview-title">Store preview</h2><p>Only visible here in the editor. Checkout is disabled.</p></div>
            <button type="button" className="dashboard-tool" onClick={returnToEditor}>Back to editor</button>
        </div>
        <div className="gamecore-store product-editor-preview" data-store-theme={light ? "light" : "dark"}>
            <div className="store-product-page">
                <div className="store-detail">
                    <ProductGallery product={data} />
                    <div className="store-detail-main">
                        {data.brand && <p className="store-eyebrow">{data.brand}</p>}
                        <h1>{data.name || 'Untitled product'}</h1>
                        {data.platform && <div className="store-product-meta"><span>{data.platform}</span></div>}
                        <div className="store-panel store-product-offer">
                            <div className="store-product-offer-top">
                                {data.price == null ? <p>{data.auction_only === '1' ? 'Auction only' : 'Price pending'}</p> : <Price product={data} />}
                            </div>
                            <p className={'store-product-availability' + (data.stock > 0 ? ' is-in-stock' : '')}>
                                {data.stock > 0 ? 'In stock · ' + data.stock + ' available' : 'Out of stock'}
                            </p>
                        </div>
                    </div>
                </div>
                <div className="store-specs">
                    <section className="store-panel"><h2>Description</h2><p>{data.description || 'No description yet.'}</p></section>
                    <section className="store-panel"><h2>Specifications</h2>
                        <dl>{[['Category', data.category], ['Condition', data.condition], ['Platform', data.platform]].filter(([, value]) => value)
                            .map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
                    </section>
                </div>
            </div>
        </div>
    </section>;
}

export default function ProductEditor({ id }) {
    const [options, setOptions] = useState(null);
    const [product, setProduct] = useState(null);
    const [condition, setCondition] = useState('new');
    const [auctionOnly, setAuctionOnly] = useState(false);
    const auctionSale = condition === 'used' && auctionOnly;
    const [photos, setPhotos] = useState([]);
    const [cover, setCover] = useState(null);
    const [mediaDirty, setMediaDirty] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [error, setError] = useState('');
    const [photoError, setPhotoError] = useState('');
    const [saving, setSaving] = useState('');
    const [preview, setPreview] = useState(null);
    const form = useRef(null);
    const objectUrls = useRef(new Set());
    const nextPhoto = useRef(0);
    const query = window.location.search;
    const back = (id ? '/products/' + encodeURIComponent(id) : '/products') + query;

    useEffect(() => {
        const controller = new AbortController();
        const params = { signal: controller.signal };
        Promise.all([
            adminRequest('categories', params),
            adminRequest('brands', params),
            id ? adminRequest('products/' + encodeURIComponent(id), params) : null,
        ]).then(([categories, brands, record]) => {
            if (controller.signal.aborted) return;
            const current = record?.data ?? null;
            const images = (current?.media ?? []).map(image => ({
                key: 'existing:' + image.id, url: image.url, cover: image.cover,
            }));
            setProduct(current);
            setCondition(current?.condition ?? 'new');
            setAuctionOnly(Boolean(Number(current?.auction_only)));
            setPhotos(images);
            setCover((images.find(image => image.cover) ?? images[0])?.key ?? null);
            setOptions({ categories: categories.data, brands: brands.data });
        }).catch(failure => {
            if (failure.name !== 'AbortError') setLoadError(failure.message);
        });
        return () => controller.abort();
    }, [id]);

    useEffect(() => {
        const urls = objectUrls.current;
        return () => {
            urls.forEach(url => URL.revokeObjectURL(url));
            urls.clear();
        };
    }, []);

    function addPhotos(files) {
        if (!files.length) return;
        setPhotoError('');
        if (files.some(file => !allowedImages.has(file.type) || file.size > 5 * megabyte)) {
            setPhotoError('Choose JPG, PNG or WebP images, up to 5 MB each.');
            return;
        }
        const uploadSize = photos.reduce((sum, photo) => sum + (photo.file?.size ?? 0), 0);
        if (photos.length + files.length > 12 || uploadSize + files.reduce((sum, file) => sum + file.size, 0) > 7 * megabyte) {
            setPhotoError('Use up to 12 images and up to 7 MB of new uploads per save.');
            return;
        }
        const added = files.map(file => {
            const url = URL.createObjectURL(file);
            objectUrls.current.add(url);
            return { key: 'local:' + nextPhoto.current++, url, file };
        });
        setPhotos([...photos, ...added]);
        if (!cover) setCover(added[0].key);
        setMediaDirty(true);
    }

    function movePhoto(index, offset) {
        const ordered = [...photos];
        const [photo] = ordered.splice(index, 1);
        ordered.splice(index + offset, 0, photo);
        setPhotos(ordered);
        setMediaDirty(true);
    }

    function removePhoto(key) {
        const remaining = photos.filter(photo => photo.key !== key);
        const removed = photos.find(photo => photo.key === key);
        if (removed?.file) {
            objectUrls.current.delete(removed.url);
            URL.revokeObjectURL(removed.url);
        }
        setPhotos(remaining);
        if (cover === key) setCover(remaining[0]?.key ?? null);
        setPhotoError('');
        setMediaDirty(true);
    }

    function openPreview() {
        const values = Object.fromEntries(new FormData(form.current));
        const image = photos.find(photo => photo.key === cover)?.url;
        const price = values.price ? Number(values.price) : null;
        setPreview({
            id: 'preview',
            ...values,
            category: options.categories.find(category => String(category.id) === values.category_id)?.name,
            brand: options.brands.find(brand => String(brand.id) === values.brand_id)?.name,
            originalPrice: price,
            price: values.sale_price ? Number(values.sale_price) : price,
            stock: Number(values.stock),
            image,
            images: photos.map(photo => photo.url),
            mediaManaged: mediaDirty || Boolean(Number(product?.media_managed)),
        });
    }

    async function save(event) {
        event.preventDefault();
        if (saving) return;
        const publication = event.nativeEvent.submitter?.value === 'published' ? 'published' : 'draft';
        if (publication === 'draft' && Number(product?.is_active)
            && !window.confirm('Save as draft and remove this product from the storefront?')) return;

        const values = new FormData(event.currentTarget);
        values.set('publication', publication);
        if (id) values.set('_method', 'PATCH');
        if (mediaDirty) {
            let upload = 0;
            const order = photos.map(photo => {
                const key = photo.file ? 'upload:' + upload : photo.key;
                if (photo.file) values.append('uploads[' + upload++ + ']', photo.file);
                if (photo.key === cover) values.set('cover', key);
                return key;
            });
            values.set('media_order', JSON.stringify(order));
        }

        setSaving(publication);
        setError('');
        try {
            const response = await adminRequest('products' + (id ? '/' + encodeURIComponent(id) : ''), { method: 'POST', data: values });
            window.location.replace('/products/' + response.data.id + query);
        } catch (failure) {
            setError(failure.message);
            setSaving('');
        }
    }

    return <AdminLayout title={id ? 'Edit product' : 'Add product'} activePage="Products" description="Manage product details, images and publishing.">
        <div className="product-editor">
            <a className="dashboard-tool product-editor-back" href={back}><i className="bi bi-arrow-left" aria-hidden="true" /> {id ? 'Back to product' : 'Back to Products'}</a>
            {loadError && <p className="management-error" role="alert">{loadError}</p>}
            {!options && !loadError && <p role="status">Loading product editor…</p>}
            {options && <>
                <form ref={form} onSubmit={save} hidden={Boolean(preview)}>
                    <fieldset disabled={Boolean(saving)} className="product-editor-fields">
                        <section className="management-card product-editor-section">
                            <h2>Product details</h2>
                            <div className="product-editor-grid">
                                <ProductFields product={product} {...options} names={['category_id', 'name', 'sku', 'description', 'brand', 'platform']} />
                                <label>Condition
                                    <select name="condition" value={condition} onChange={event => {
                                        setCondition(event.target.value);
                                        if (event.target.value === 'new') setAuctionOnly(false);
                                    }}>
                                        <option value="new">New</option>
                                        <option value="used">Used</option>
                                    </select>
                                </label>
                                {condition === 'used' ? <label>Sale method
                                    <select name="auction_only" value={auctionOnly ? '1' : '0'}
                                        onChange={event => setAuctionOnly(event.target.value === '1')}>
                                        <option value="0">Fixed price</option>
                                        <option value="1">Auction only</option>
                                    </select>
                                </label> : <input type="hidden" name="auction_only" value="0" />}
                            </div>
                        </section>
                        <ProductMedia photos={photos} cover={cover} onFiles={addPhotos} onMove={movePhoto} onRemove={removePhoto}
                            onCover={key => { setCover(key); setMediaDirty(true); }} />
                        {photoError && <p className="management-error" role="alert">{photoError}</p>}
                        <section className="management-card product-editor-section">
                            <h2>Pricing and inventory</h2>
                            <div className="product-editor-grid">
                                <ProductFields product={product} {...options} names={auctionSale ? ['cost_price', 'stock'] : ['price', 'cost_price', 'sale_price', 'stock']} />
                            </div>
                        </section>
                        {error && <p className="management-error" role="alert">{error}</p>}
                        <div className="management-card product-editor-actions">
                            <button type="button" onClick={openPreview}>Preview</button>
                            <button type="submit" value="draft" formNoValidate>{saving === 'draft' ? 'Saving…' : 'Save draft'}</button>
                            <button type="submit" value="published" className="management-primary">
                                {saving === 'published' ? 'Publishing…' : Number(product?.is_active) ? 'Update published product' : 'Publish'}
                            </button>
                        </div>
                    </fieldset>
                </form>
                {preview && <Preview data={preview} returnToEditor={() => setPreview(null)}
                    light={document.documentElement.dataset.adminTheme === 'light'} />}
            </>}
        </div>
    </AdminLayout>;
}
