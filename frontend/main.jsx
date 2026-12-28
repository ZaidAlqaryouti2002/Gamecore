import React from 'react';
import { createRoot } from 'react-dom/client';
import '../backend/public/css/admin.css';
import '../backend/public/css/admin-management.css';
import '../backend/public/css/admin-dashboard.css';
import './vendor/bootstrap-icons/bootstrap-icons.min.css';
import './navigation.css';
import Orders from './pages/Orders.jsx';
import Auctions from './pages/Auctions.jsx';
import Users from './pages/Users.jsx';
import Products from './pages/Products.jsx';
import Categories from './pages/Categories.jsx';
import Reviews from './pages/Reviews.jsx';
import Insights from './pages/Insights.jsx';
import Dashboard from './pages/Dashboard.jsx';
import { AdminProfileContext } from './components/AdminLayout.jsx';
import Profile from './pages/Profile.jsx';
import AdminSignInRequired from './components/AdminSignInRequired.jsx';
import { adminRequest } from './adminRequest.js';

const page = window.location.pathname.split('/')[1];
const screens = {
    dashboard: <Dashboard />,
    insights: <Insights />,
    categories: <Categories />,
    auctions: <Auctions detailId={window.location.pathname.split('/')[2]} />,
    profile: <Profile />,
    products: <Products detailId={window.location.pathname.split('/')[2]} />,
    orders: <Orders detailId={window.location.pathname.split('/')[2]} />,
    users: <Users detailId={window.location.pathname.split('/')[2]} />,
    reviews: <Reviews />,
};

const root = createRoot(document.getElementById('root'));
const path = window.location.pathname.replace(/\/+$/, '') || '/';
if (path === '/admin/login') {
    import('./pages/Login.jsx').then(({ default: AdminLogin }) => root.render(<AdminLogin />));
} else if (path === '/login' || path === '/register') {
    window.location.replace('/shop' + path + window.location.search);
} else if (path === '/') {
    window.location.replace('/shop');
} else if (page === 'shop') {
    import('./storefront/Storefront.jsx').then(({ default: Storefront }) => root.render(<Storefront />));
} else if (Object.hasOwn(screens, page)) {
    root.render(<main className="admin-main admin-access"><p role="status">Checking admin session…</p></main>);
    adminRequest('profile').then(({ data }) => root.render(
        <AdminProfileContext.Provider value={data}>{screens[page]}</AdminProfileContext.Provider>
    )).catch(error => {
        if (error.status === 401 || error.status === 403) {
            root.render(<AdminSignInRequired />);
        } else {
            root.render(screens[page]);
        }
    });
} else {
    window.location.replace('/shop');
}
