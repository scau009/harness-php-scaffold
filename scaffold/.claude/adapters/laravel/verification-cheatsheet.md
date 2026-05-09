# Laravel Verification Cheat Sheet

Laravel 框架特定验证命令速查表。设计验证命令时与本文件对照。

## 占位符映射

`verification-conventions.md` 中的通用占位符在 Laravel 项目中的对应值：

| 占位符 | Laravel 值 | 说明 |
|--------|-----------|------|
| `{{TEST_CMD}}` | `php artisan test` | 测试运行器（Pest/PHPUnit） |
| `{{FORMAT_CMD}}` | `vendor/bin/pint` | 代码格式化（Laravel Pint） |
| `{{STATIC_ANALYSIS_CMD}}` | `vendor/bin/phpstan analyze` | 静态分析 |
| `{{LINT_CMD}}` | `php -l` | 语法检查 |
| `{{CONSOLE}}` | `php artisan` | Artisan 控制台 |
| `{{DB_CLI}}` | `php artisan db` 或 `mysql` | 数据库 CLI（优先用 `php artisan db`） |
| `{{DB_NAME}}` | 从 `.env` 的 `DB_DATABASE` 解析 | 数据库名 |
| `{{INSTALL_CMD}}` | `composer install` | 依赖安装 |
| `{{DEV_SERVER_CMD}}` | `php artisan serve` | 开发服务器 |

> `{{DB_CLI}}` 首选 `php artisan db`，它复用 `.env` 中的数据库连接配置。仅在 `artisan db` 不可用时回退到 `mysql` 并手动指定参数。`{{DB_NAME}}` 用 `grep DB_DATABASE .env | cut -d= -f2` 提取。

## 退出码约定

| 命令 | 退出码 0 含义 | 退出码非 0 含义 |
|------|--------------|-----------------|
| `php artisan test` | 全部测试通过 | 有测试失败或错误 |
| `vendor/bin/pint --test` | 无需修复 | 有文件需要修复 |
| `vendor/bin/phpstan analyze` | 无错误 | 有静态分析错误 |
| `php -l file.php` | 语法正确 | 语法错误 |
| `php artisan route:list` | 路由有效 | 路由错误 |
| `php artisan migrate:status` | 迁移状态可查 | 数据库连接失败或迁移未执行 |
| `php artisan config:show <key>` | 配置键存在 | 配置键不存在或无效 |
| `php artisan db --execute="<SQL>"` | SQL 执行成功 | SQL 执行失败 |

## 按任务类型的验证命令

| 任务类型 | 推荐验证命令 |
|----------|-------------|
| 安装依赖 | `composer show <package> --quiet` |
| 配置组件 | `php artisan config:show <key>` |
| 数据库迁移 | `php artisan migrate:status` + `php artisan db --execute="SHOW COLUMNS FROM <table>"` |
| Model 类 | `php -l app/Models/X.php` + `php artisan test --filter=XTest` |
| Service 类 | `php -l app/Services/X.php` + `php artisan test --filter=XTest` |
| Controller | `php -l app/Http/Controllers/X.php` + `php artisan route:list \| grep "route_name"` + `php artisan test --filter=XTest` |
| Form Request | `php -l app/Http/Requests/XRequest.php` + `php artisan test --filter=XTest` |
| 测试 | `php artisan test --filter=SpecificTestName` |
| QA 全量 | `vendor/bin/pint --test` + `vendor/bin/phpstan analyze` + `php artisan test` |

## 关键注意事项

- `php artisan route:list` 是路由的唯一真相来源，绝不猜测或编造路由路径/名称。API 路由在 `routes/api.php`，Web 路由在 `routes/web.php`。
- `php artisan test` 默认使用 `.env.testing` 而非 `.env`。验证命令需要数据库时，确保 `.env.testing` 中的 `DB_DATABASE` 已配置且数据库已创建。
- `vendor/bin/pint --test` 采用"退出码非 0 = 需要修复"的语义，与 `php-cs-fixer --dry-run` 一致。不要因为退出码非 0 就判定失败 —— 这是预期行为。
- `php artisan db` 是 Laravel 11+ 的命令（旧版用 `php artisan db:show`）。检查项目 Laravel 版本后选择正确的命令。
- Laravel HTTP Test helpers（`$this->get('/api/...')`）不是端到端验证的替代品 —— HTTP API 变更的验证仍必须包含 curl 命令。
- `php artisan migrate:status` 需要数据库连接，验证前确保 `.env`（或 `.env.testing`）中 DB 相关变量已设置。
