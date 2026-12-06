import React, { useEffect } from 'react';
import favicon from './assets/gc-favicon.svg';
import StoreLayout from './StoreLayout.jsx';
import Home from './Home.jsx';
import Catalog from './Catalog.jsx';
import ProductDetails from './ProductDetails.jsx';
import ShoppingCart from './ShoppingCart.jsx';
import { AccountForm, CustomerProfile } from './Account.jsx';
import { About, Support } from './Information.jsx';
import { Button, EmptyState } from './StoreControls.jsx';
import { shop } from './storefrontData.js';
import { useCatalog } from './useCatalog.js';
import { useCart } from './useCart.js';
import { useCustomerSession } from './useCustomerSession.js';
import './storefront.css';

const catalogPages = ['catalog', 'consoles', 'games', 'accessories', 'deals'];
const titles = { '': 'Shop', catalog: 'Products', consoles: 'Consoles', games: 'Games', accessories: 'Accessories', deals: 'Deals',
    product: 'Product Details', cart: 'Shopping Cart', login: 'Sign In', register: 'Sign Up', profile: 'My Profile', about: 'About', support: 'Support' };

export default function Storefront() {
    const [, , page = '', id = ''] = window.location.pathname.split('/');
    const needsCatalog = catalogPages.includes(page) || ['', 'product', 'cart'].includes(page);
    const catalog = useCatalog(needsCatalog);
    const cart = useCart();
    const session = useCustomerSession();

    useEffect(() => { document.title = (Object.hasOwn(titles, page) ? titles[page] : 'Page unavailable') + ' | GameCore'; }, [page]);

    useEffect(() => {
        const icon = document.createElement('link');
        icon.rel = 'icon';
        icon.href = favicon;
        document.head.append(icon);
        return () => icon.remove();
    }, []);

    let content;
    if (catalogPages.includes(page)) content = <Catalog page={page} catalog={catalog} cart={cart} />;
    else switch (page) {
        case '': content = <Home catalog={catalog} />; break;
        case 'product': content = <ProductDetails id={id} catalog={catalog} cart={cart} />; break;
        case 'cart': content = <ShoppingCart catalog={catalog} cart={cart} />; break;
        case 'login': content = <AccountForm session={session} />; break;
        case 'register': content = <AccountForm register session={session} />; break;
        case 'profile': content = <CustomerProfile session={session} cart={cart} />; break;
        case 'about': content = <About />; break;
        case 'support': content = <Support />; break;
        default: content = <EmptyState title="Page unavailable" action={<Button href={shop()}>Back to Home</Button>} />;
    }

    return <StoreLayout page={page} count={cart.count} session={session}>{content}</StoreLayout>;
}
