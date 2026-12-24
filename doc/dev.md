# Development

Clinic management app built with Laravel 13, Inertia 3, React 19, TypeScript, MUI 9 and React Hook Form.

## Requirements
PHP 8.4+, Composer, Node.js with npm, `sqlite3`.

## Setup
```bash
composer setup
```
Or step by step:
```bash
composer install
git config core.hooksPath .githooks
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate
npm install
npm run build
```

## Run
```bash
composer dev
```
Starts `php artisan serve` (with 20M upload limit), `php artisan queue:listen` and Vite together.

## Checks
```bash
php artisan test tests/Feature/PatientResponseTest.php
php artisan test --filter=<test_name>
composer test
vendor/bin/pint --dirty
npx tsc --noEmit
npm run lint
npm run lint:fix
npm run build
```
`npm run lint` and `tests/Unit/NoCommentsTest.php` fail on code comments. `tests/Unit/AgentDocsTest.php` fails when the agent docs name a path that no longer exists.

No static analyzer is configured. Tests use in-memory SQLite (`phpunit.xml`).

## Commits
`.githooks/commit-msg` checks every message: start with a verb, no tag, at most 50 characters, no final period. Fix a rejected message; do not use `--no-verify`.

## Database
Development uses `database/database.sqlite`.
```bash
composer db:dump
composer db:restore
```

## Docs
- Agent rules and skill router: `AGENTS.md`
- Skills: `.agents/skills/`
