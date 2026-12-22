# GameCore

GameCore is a gaming e-commerce platform with auctions for used items. Customers can buy new games, consoles, and accessories or bid on used items listed by the store. The admin dashboard manages the catalog, auctions, orders, and reporting. Built as a Masterpiece project for Orange Coding Academy.

![GameCore storefront showing the featured game carousel and platform shortcuts](docs/screenshots/storefront.png)

## Features

| Storefront | Admin dashboard |
| --- | --- |
| Browse games, consoles, accessories, and in-stock deals. Narrow the catalog by platform, price, or availability. | Manage categories, products, customers, orders, and reviews. |
| View product galleries, compare products, and ask the shopping assistant for recommendations. | Save product drafts, preview and publish listings, and upload, reorder, or select a cover image. |
| Bid on used items, follow bids in My Bids, and pay for a won auction through Stripe. | Create an auction with a new used item or an eligible existing product, schedule it, and review its bids. |
| Place an order with cash on delivery or Stripe Checkout. View shipment tracking and order status history in the account area. | Update fulfillment status and tracking numbers. Review sales and inventory and export a 30-day product sales CSV. |

## Screenshots

### Storefront auctions

![Auction listings showing item condition, time remaining, and starting bid](docs/screenshots/auctions.png)

### Admin product details

![Admin product details showing the gallery, pricing, inventory, and publishing actions](docs/screenshots/admin-product.png)

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite, CSS, Bootstrap Icons |
| Backend | PHP, Laravel 12, Eloquent |
| Database | MySQL or MariaDB |
| Integrations | Stripe Checkout, Google sign-in through Laravel Socialite, Ollama for AI features |

[`frontend/`](frontend/) contains the React storefront and admin dashboard. [`backend/`](backend/) contains the API, database migrations and seeders, and Blade views.

## Run locally

Install PHP 8.2 or newer with `pdo_mysql`, Composer, Node.js 22.12 or newer, and MySQL or MariaDB. Create an empty local database named `gamecore`.

**1. Configure Laravel.** From the repository root, switch to `backend/` and install the dependencies.

```sh
cd backend
composer install
php -r "file_exists('.env') || copy('.env.example', '.env');"
```

Set the database settings in `backend/.env` to match your local server.

```dotenv
APP_URL=http://127.0.0.1:8000
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=gamecore
DB_USERNAME=your_local_db_user
DB_PASSWORD=your_local_db_password
```

The product migrations use MySQL-compatible `ALTER TABLE … ADD CONSTRAINT` syntax. Use the MySQL connection for local installation.

**2. Load demo data and start Laravel.** Run these commands from `backend/` on a fresh local setup.

```sh
php artisan key:generate
php artisan migrate --seed
php artisan serve --host=127.0.0.1 --port=8000
```

**3. Start the React app.** Open a second terminal from the repository root.

```sh
cd frontend
npm ci
npm run dev
```

| Page | Local URL |
| --- | --- |
| Storefront | [127.0.0.1:5173/shop](http://127.0.0.1:5173/shop) |
| Auctions | [127.0.0.1:5173/shop/auctions](http://127.0.0.1:5173/shop/auctions) |
| Customer registration | [127.0.0.1:5173/shop/register](http://127.0.0.1:5173/shop/register) |
| Admin sign-in | [127.0.0.1:5173/admin/login](http://127.0.0.1:5173/admin/login) |

Vite proxies API requests to Laravel. If Laravel is running on another port, update `SERVER_PORT` and `APP_URL` in `backend/.env` and restart Vite. Use `127.0.0.1` consistently for both servers.

### Create a local admin account

Register a dedicated demo account at `/shop/register`, then sign out. In `backend/`, run `php artisan tinker` and promote that account using its email.

```php
$admin = \App\Models\User::where('email', 'your-local-admin@example.test')->firstOrFail();
$admin->role = 'admin';
$admin->is_active = true;
$admin->save();
```

Sign in at `/admin/login` with that account. Register a separate customer account to test checkout and bidding.

### Optional integrations

| Integration | Local setup |
| --- | --- |
| Stripe Checkout | Set `STRIPE_SECRET` and `STRIPE_WEBHOOK_SECRET` using Stripe test credentials. Forward checkout webhooks to `http://127.0.0.1:8000/api/store/stripe/webhook`. |
| Auction settlement | Run `php artisan schedule:work` from `backend/`. The scheduler settles ended auctions and checks overdue payment reservations. |
| Google sign-in | Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI` in `backend/.env`. Register the same callback URL in Google. |
| AI features | Run Ollama on `127.0.0.1:11434` with the `qwen3:4b-instruct` model. |

## Try the main workflows

1. **Publish a product.** In Admin → Products, create a draft, upload images, set a cover, preview, and publish. Open the product from the storefront catalog.
2. **Run an auction.** In Admin → Auctions, create a used item or choose an eligible one, set the starting price and schedule, then view the listing and bid as a customer.
3. **Track an order.** Place a cash-on-delivery order as a customer. In Admin → Orders, change the order status and add a tracking number, then check both updates in the customer's order history.

Product and gallery image references are documented in the [catalog image sources](backend/public/assets/catalog-image-sources.txt) and [gallery sources](frontend/storefront/gallery/sources.txt).
