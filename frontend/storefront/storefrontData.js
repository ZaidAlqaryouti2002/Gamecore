import { storeRequest } from './storeRequest.js';

export async function getProducts(signal) {
    const { data } = await storeRequest('products', { signal });
    return data;
}

const currency = new Intl.NumberFormat('en-JO', { style: 'currency', currency: 'JOD' });
export const money = value => currency.format(Number(value));
export const shop = (path = '') => '/shop' + (path ? '/' + path : '');

// Twelve cards fill complete rows in the one-, two-, three- and four-column layouts.
const cardsPerPage = 12;

export function paginateCards(results, requestedPage) {
    const pageCount = Math.ceil(results.length / cardsPerPage);
    const currentPage = Math.min(requestedPage, Math.max(1, pageCount));
    const start = (currentPage - 1) * cardsPerPage;
    return { currentPage, pageCount, visible: results.slice(start, start + cardsPerPage) };
}

export function discount(product) {
    const price = Number(product.price);
    const original = Number(product.originalPrice);
    return price >= 0 && original > price ? (original - price) / original * 100 : 0;
}

export function isAvailableDeal(product) {
    return Number(product.stock) > 0 && discount(product) > 0;
}

export function productOptions(product, field) {
    const value = field === 'platform' ? product.platforms || product.platform : product[field];
    return (Array.isArray(value) ? value : String(value ?? '').split(',')).map(value => String(value).trim()).filter(Boolean);
}

export function isHandheld(product) {
    return product.category === 'gaming-devices' && productOptions(product, 'platform')
        .some(value => /^handheld$/i.test(value));
}

export const accessoryTypes = [
    ['Headset', 'Headsets', 'headphones'],
    ['Controller', 'Controllers', 'controller'],
    ['Case', 'Cases', 'suitcase'],
    ['Dock', 'Docks', 'device-hdd'],
];

export function categoryLabel(slug) {
    return categoryLinks.find(([, path]) => path === slug)?.[0] ?? slug?.replace(/^./, letter => letter.toUpperCase());
}

export const categoryLinks = [
    ['Gaming Devices', 'gaming-devices', 'controller'],
    ['Games', 'games', 'disc'],
    ['Accessories', 'accessories', 'headphones'],
];
