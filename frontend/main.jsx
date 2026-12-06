import React from 'react';
import { createRoot } from 'react-dom/client';
import '../backend/public/css/admin.css';
import '../backend/public/css/admin-management.css';
import '../backend/public/css/admin-dashboard.css';
import './vendor/bootstrap-icons/bootstrap-icons.min.css';
import './navigation.css';
import Login from './pages/Login.jsx';
import Orders from './pages/Orders.jsx';
import Users from './pages/Users.jsx';
import Products from './pages/Products.jsx';
import Categories from './pages/Categories.jsx';
import Reviews from './pages/Reviews.jsx';
import Insights from './pages/Insights.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Profile from './pages/Profile.jsx';

const page = window.location.pathname.split('/')[1];
const screens = {
    login: <Login />,
    dashboard: <Dashboard />,
    insights: <Insights />,
    categories: <Categories />,
    profile: <Profile />,
    products: <Products detailId={window.location.pathname.split('/')[2]} />,
    orders: <Orders detailId={window.location.pathname.split('/')[2]} />,
    users: <Users detailId={window.location.pathname.split('/')[2]} />,
    reviews: <Reviews />,
};

const root = createRoot(document.getElementById('root'));
if (window.location.pathname === '/') {
    window.location.replace('/dashboard');
} else if (page === 'shop') {
    import('./storefront/Storefront.jsx').then(({ default: Storefront }) => root.render(<Storefront />));
} else {
    root.render(Object.hasOwn(screens, page) ? screens[page] : <Categories />);
}
