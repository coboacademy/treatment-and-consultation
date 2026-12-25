# Set up the app locally

You’ll need PHP 8.5 with SQLite (PDO), XML, mbstring and ZIP extensions, Composer 2, and Node.js 22.12 or newer with npm.

## 1. Install dependencies

Run these commands from the cloned project folder.

```bash
composer install
npm ci
```

## 2. Configure the app

```bash
cp .env.example .env
php artisan key:generate
```

## 3. Create and seed the database

```bash
touch database/database.sqlite
php artisan migrate
php artisan db:seed
```

When prompted, choose a password for `admin@example.com`. The seeder also loads roles, the gazetteer, and default settings.

## 4. Start the app and sign in

```bash
composer dev
```

Open [http://localhost:8000](http://localhost:8000) and sign in with `admin@example.com` and the password from step 3.
