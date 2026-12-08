import { storeRequest } from './storeRequest.js';

export async function getProducts(signal) {
    const { data } = await storeRequest('products', { signal });
    return data;
}

const currency = new Intl.NumberFormat('en-JO', { style: 'currency', currency: 'JOD' });
export const money = value => currency.format(Number(value));
export const shop = (path = '') => '/shop' + (path ? '/' + path : '');

export function discount(product) {
    const price = Number(product.price);
    const original = Number(product.originalPrice);
    return price >= 0 && original > price ? (original - price) / original * 100 : 0;
}

export function productOptions(product, field) {
    const value = field === 'platform' ? product.platforms || product.platform : product[field];
    return (Array.isArray(value) ? value : String(value ?? '').split(',')).map(value => String(value).trim()).filter(Boolean);
}

export const categoryLinks = [
    ['Consoles', 'consoles', 'controller'],
    ['Games', 'games', 'disc'],
    ['Accessories', 'accessories', 'headphones'],
];
