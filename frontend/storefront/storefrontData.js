import gtaCover from './assets/gta-vi-cover.jpg';

const demoGame = {
    id: 'gta-vi-ps5-demo',
    name: 'Grand Theft Auto VI',
    category: 'games',
    brand: 'Rockstar Games',
    genre: 'Action-adventure',
    platforms: ['PS5'],
    image: gtaCover,
    price: 69.99,
    stock: 0,
    description: 'Explore Vice City and the state of Leonida. This is a demo listing with an illustrative price.',
};

const catalogUrl = 'https://6acf791903feaa52b21e960e.mockapi.io/api/v1/Products';

export async function getProducts(signal) {
    const response = await fetch(catalogUrl, { signal });
    if (!response.ok) throw new Error('Could not load products. Please try again.');
    const products = await response.json();
    if (!Array.isArray(products)) throw new Error('The catalog is currently unavailable.');
    return products.some(product => product.category === demoGame.category && product.name === demoGame.name)
        ? products
        : [...products, demoGame];
}

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const money = value => dollars.format(Number(value));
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
