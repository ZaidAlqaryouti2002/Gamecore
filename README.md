# GameCore

The repository contains two applications.

- `backend/`: Laravel API, database migrations, and Blade views.
- `frontend/`: React admin interface.

## Local development

Open two terminals from the repository root.

```powershell
cd backend
php artisan serve --host=127.0.0.1 --port=8000
```

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Open the React admin at http://127.0.0.1:5173/login. Vite forwards API requests to Laravel on port 8000. Use `127.0.0.1` for both servers.

On a new checkout, install Composer dependencies and configure the Laravel environment and database from `backend/` before starting the server.
