# Getting started

This system is a web application for managing patient records, appointments, visits, prescriptions, vaccination and billing.

## 1. Clone the repository

```bash
git clone git@github.com:longheng369/clinic.git
cd clinic
```

## 2. Set up the app

You’ll need PHP 8.5 with SQLite (PDO), XML, mbstring and ZIP extensions, Composer 2, and Node.js 22.12 or newer with npm.

Install the dependencies, configure the project’s Git hooks and create the local environment file.

```bash
composer install
npm ci
git config core.hooksPath .githooks
cp .env.example .env
php artisan key:generate
```

Create the local SQLite database and load the initial data.

```bash
touch database/database.sqlite
php artisan migrate
php artisan db:seed
```

When prompted, choose a password for `admin@example.com`. The seeder also loads roles, address data and default settings.

## 3. Start the app and sign in

```bash
composer dev
```

Keep the command running and open [http://localhost:8000/login](http://localhost:8000/login). Sign in with `admin@example.com` and the password you chose during setup.
