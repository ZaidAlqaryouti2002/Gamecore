import React from 'react';
import { createRoot } from 'react-dom/client';
import '../public/css/admin.css';
import '../public/css/admin-management.css';
import '../public/css/admin-dashboard.css';
import './vendor/bootstrap-icons/bootstrap-icons.min.css';
import './navigation.css';
import Orders from './pages/Orders.jsx';
import Users from './pages/Users.jsx';
import Products from './pages/Products.jsx';
import Categories from './pages/Categories.jsx';
import ManagementPage from './pages/ManagementPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Profile from './pages/Profile.jsx';

const page = window.location.pathname.split('/')[1];
const screens = {
    dashboard: <Dashboard />,
    categories: <Categories />,
    profile: <Profile />,
    products: <Products detailId={window.location.pathname.split('/')[2]} />,
    orders: <Orders detailId={window.location.pathname.split('/')[2]} />,
    users: <Users detailId={window.location.pathname.split('/')[2]} />,
    reviews: <ManagementPage resource="reviews" />,
};

createRoot(document.getElementById('root')).render(Object.hasOwn(screens, page) ? screens[page] : <Categories />);
