# Symfony Verification Pitfalls

Symfony 框架特定的验证命令设计坑。通用 shell 坑见 `../verification-pitfalls.md`。

## Format
Each entry: `- <date>: <problem> — wrong → correct`

## Entries

- Symfony config alias — `debug:config framework.validation` does not exist as an alias; use `debug:config framework` to check all framework config. Always verify aliases with `bin/console debug:config --list`.
- API routes registered via controller attributes may differ from what names suggest — always check with `bin/console debug:router` before writing curl verification commands.
- `php bin/console doctrine:schema:validate` requires the database to exist first. Verification commands that depend on DB state must include `doctrine:database:create` or equivalent pre-check.
- PHP built-in server does not route `.json` extension files correctly — MIME type handling issue — router.php needs explicit handling for extension paths.
