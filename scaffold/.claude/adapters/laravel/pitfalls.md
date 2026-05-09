# Laravel Verification Pitfalls

Laravel 框架特定的验证命令设计坑。通用 shell 坑见 `../verification-pitfalls.md`。

## Format
Each entry: `- <date>: <problem> — wrong → correct`

## Entries

- Laravel route naming and path are defined in `routes/api.php` and `routes/web.php` — never guess route URIs or names. Always check with `php artisan route:list` before writing curl verification commands.
- `php artisan test` uses `.env.testing` for database credentials, not `.env`. Verification commands that depend on database state must ensure `.env.testing` is configured or override with `--env` flag.
- `php artisan db` was introduced in Laravel 11 — in older versions the command is `php artisan db:show`. Check the project's Laravel version before writing DB verification commands.
- `php artisan migrate:status` requires a working database connection. Verification scripts must include a connectivity check (e.g., `php artisan db --execute="SELECT 1"`) before running migration status.
- `vendor/bin/pint --test` exit code is non-zero when files need formatting — this is the correct CI behavior. Do not use `vendor/bin/pint` without `--test` in verification commands; it auto-fixes and exits 0, hiding issues.
- Laravel's HTTP test methods (`$this->getJson()`, `$this->postJson()`) run in a simulated request environment — they do not bind to a TCP port. They cannot replace curl-based API verification.
- `php artisan route:list` output format differs between Laravel 10 and 11 — do not parse the table output with fixed column positions. Use `php artisan route:list --json` when available (Laravel 11+).
- API routes in `routes/api.php` do not include session or CSRF middleware by default — curl verification commands should not send `X-CSRF-TOKEN` headers for API routes.
- `php artisan config:cache` caches config and will cause `.env` changes to be ignored — verification must use `config:clear` or `config:show` instead.
- Eloquent models have `$fillable` / `$guarded` for mass assignment protection — POST/PUT curl verification that creates models will fail with 500 if the tested fields are not in `$fillable`.
