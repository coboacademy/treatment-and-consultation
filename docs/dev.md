# Development

Clinic management app built with Laravel 13, Inertia 3, React 19, TypeScript, MUI 9 and React Hook Form.

## Requirements
PHP 8.5 (8.4 also supported) with XML, ZIP, mbstring and SQLite extensions, Composer, Node.js with npm, `sqlite3`.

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
There is no registration page. After migrating, run `php artisan db:seed` to seed roles and permissions, the default admin, medicine instructions, medication routes, units and diagnostic tests. To create only the default admin, run `php artisan db:seed --class=DefaultAdminSeeder`. If there is no active admin, the seeder creates `admin@example.com` and asks you to enter its password with input hidden. Use the full seed only on development databases.

`php artisan db:seed` also imports the gazetteer for patient addresses from the headerless `.xlsx` files in `storage/app/gazetteer`.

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

## Agent prompts
`.claude/hooks/ask-definition-of-done.php` runs on every Claude Code prompt. When a prompt is open-ended and has no definition of done, it tells the agent to ask first ("Define done" in `AGENTS.md`). To skip the question, add `Done when: ...` or `you decide` to the prompt.

## Database
Development uses `database/database.sqlite`.
```bash
composer db:dump
composer db:restore
```

## Docs
- New developer guide: `docs/developer-guide.md`
- Agent rules and skill router: `AGENTS.md`
- Skills: `.agents/skills/`
- Clinic terms: `GLOSSARY.md`
- Design decisions: `docs/adr/`
