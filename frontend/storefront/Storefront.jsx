import React, { useEffect } from 'react';
import StoreLayout from './StoreLayout.jsx';
import Home from './Home.jsx';
import Auctions from './Auctions.jsx';
import Catalog from './Catalog.jsx';
import ProductDetails from './ProductDetails.jsx';
import CartConfirmation from './CartConfirmation.jsx';
import Checkout from './Checkout.jsx';
import ShoppingCart from './ShoppingCart.jsx';
import { AccountForm, CustomerProfile } from './Account.jsx';
import { About, Support } from './Information.jsx';
import { Button, EmptyState } from './StoreControls.jsx';
import { shop } from './storefrontData.js';
import { useCatalog } from './useCatalog.js';
import { useCart } from './useCart.js';
import { useCustomerSession } from './useCustomerSession.js';
import './storefront.css';

const catalogPages = ['catalog', 'gaming-devices', 'games', 'accessories', 'deals'];
const titles = { '': 'Shop', catalog: 'Products', 'gaming-devices': 'Gaming Devices', games: 'Games', accessories: 'Accessories', deals: 'Deals', auctions: 'Auctions',
    product: 'Product Details', cart: 'Shopping Cart', checkout: 'Checkout', login: 'Sign In', register: 'Sign Up', profile: 'My Profile', about: 'About', support: 'Support' };

export default function Storefront() {
    const [, , route = '', id = ''] = window.location.pathname.split('/');
    const page = route === 'consoles' ? 'gaming-devices' : route;
    useEffect(() => {
        if (route === 'consoles') {
            const url = new URL(window.location.href);
            url.pathname = '/shop/gaming-devices';
            window.history.replaceState(window.history.state, '', url);
        }
    }, [route]);
    const auctionCheckout = page === 'checkout' && new URLSearchParams(window.location.search).has('auction');
    const needsCatalog = !auctionCheckout && (catalogPages.includes(page) || ['', 'product', 'cart', 'checkout'].includes(page));
    const catalog = useCatalog(needsCatalog);
    const session = useCustomerSession();
    const cart = useCart(session);

    useEffect(() => { document.title = (Object.hasOwn(titles, page) ? titles[page] : 'Page unavailable') + ' | GameCore'; }, [page]);

    let content;
    if (catalogPages.includes(page)) content = <Catalog page={page} catalog={catalog} cart={cart} />;
    else switch (page) {
        case '': content = <Home catalog={catalog} cart={cart} />; break;
        case 'auctions': content = <Auctions id={id} session={session} />; break;
        case 'product': content = <ProductDetails id={id} catalog={catalog} cart={cart} />; break;
        case 'checkout': content = <Checkout catalog={catalog} cart={cart} session={session} />; break;
        case 'cart': content = <ShoppingCart catalog={catalog} cart={cart} />; break;
        case 'login': content = <AccountForm session={session} />; break;
        case 'register': content = <AccountForm register session={session} />; break;
        case 'profile': content = <CustomerProfile session={session} />; break;
        case 'about': content = <About />; break;
        case 'support': content = <Support />; break;
        default: content = <EmptyState title="Page unavailable" action={<Button href={shop()}>Back to Home</Button>} />;
    }

    return <StoreLayout catalog={needsCatalog ? catalog : null} page={page} count={cart.count} session={session}>
        {cart.error && !cart.addedProduct && page !== 'checkout' && <p role="alert" className="store-error">{cart.error}</p>}
        {content}
        <CartConfirmation cart={cart} products={catalog.products} />
    </StoreLayout>;
}
