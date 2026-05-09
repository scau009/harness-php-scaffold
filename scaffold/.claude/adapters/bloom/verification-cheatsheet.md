# Bloom Framework Verification Cheat Sheet

Bloom Framework (基于 Laravel) 验证命令速查表。设计验证命令时与本文件对照。

## 占位符映射

`verification-conventions.md` 中的通用占位符在 Bloom 项目中的对应值：

| 占位符 | Bloom 值 | 说明 |
|--------|---------|------|
| `{{TEST_CMD}}` | `./vendor/bin/phpunit` | 测试运行器（PHPUnit + orchestra/testbench） |
| `{{FORMAT_CMD}}` | `./vendor/bin/php-cs-fixer fix` | 代码格式化（php-cs-fixer，非 pint） |
| `{{STATIC_ANALYSIS_CMD}}` | `./vendor/bin/phpstan analyze` | 静态分析 |
| `{{LINT_CMD}}` | `./vendor/bin/phplint` | 语法检查（overtrue/phplint） |
| `{{CONSOLE}}` | `php artisan` | Laravel Artisan 控制台 |
| `{{DB_CLI}}` | `php artisan db` 或 `mysql` | 数据库 CLI |
| `{{DB_NAME}}` | 从 `.env` 或 `.env.phpunit` 的 `DB_DATABASE` 解析 | 数据库名 |
| `{{INSTALL_CMD}}` | `composer install` | 依赖安装 |
| `{{DEV_SERVER_CMD}}` | `php artisan serve` | 开发服务器 |
| `{{FRAMEWORK_CLI}}` | `./vendor/bin/framework` | Bloom 框架 CLI（codegen/docgen/mapgen） |

> `{{DB_CLI}}` 首选 `php artisan db`，复用 `.env` 数据库连接。`{{DB_NAME}}` 用 `grep DB_DATABASE .env.phpunit | cut -d= -f2` 提取（测试环境），生产环境取 `.env`。`{{LINT_CMD}}` 是 `./vendor/bin/phplint`，不是 `php -l`。

## 退出码约定

| 命令 | 退出码 0 含义 | 退出码非 0 含义 |
|------|--------------|-----------------|
| `./vendor/bin/phpunit` | 全部测试通过 | 有测试失败或错误 |
| `./vendor/bin/php-cs-fixer fix --dry-run` | 无需修复 | 有文件需要修复 |
| `./vendor/bin/phpstan analyze` | 无错误 | 有静态分析错误 |
| `./vendor/bin/phplint` | 语法正确 | 语法错误 |
| `php artisan route:list` | 路由有效 | 路由错误 |
| `./vendor/bin/framework updatePhpunitDb` | 测试数据库更新成功 | 更新失败 |
| `php artisan model:clear` 或清除缓存 | 缓存清除成功 | 清除失败 |

## 按任务类型的验证命令

| 任务类型 | 推荐验证命令 |
|----------|-------------|
| 安装依赖 | `composer show bloom-packages/framework --quiet` |
| Model Data 层 | `./vendor/bin/phplint app/Model/*/Item/Data.php` + `./vendor/bin/phpunit --filter=XDataTest` |
| Model Logical 层 | `./vendor/bin/phplint app/Model/*/Item/Logical.php` + `./vendor/bin/phpunit --filter=XLogicalTest` |
| Model Find 层 | `./vendor/bin/phplint app/Model/*/Item/Find.php` + `./vendor/bin/phpunit --filter=XFindTest` |
| View 层 | `./vendor/bin/phplint app/View/*/*.php` + `php artisan route:list \| grep "route"` + `./vendor/bin/phpunit --filter=XViewTest` |
| SDK 层 | `./vendor/bin/phplint app/Sdk/*/*.php` + `./vendor/bin/phpunit --filter=XSdkTest` |
| 代码生成 | `./vendor/bin/framework codegen inputDoc=<doc>` + `./vendor/bin/framework updatePhpunitDb` |
| QA 全量 | `./vendor/bin/php-cs-fixer fix --dry-run` + `./vendor/bin/phpstan analyze` + `./vendor/bin/phpunit` |

## 关键注意事项

- **测试环境**使用 `.env.phpunit`，不是 `.env.testing`。验证命令需要数据库时，确保 `.env.phpunit` 中 `DB_DATABASE` 已配置且数据库已创建。测试基类是 `Bloom\Framework\Tests\TestCase`（library 模式）或 `Bloom\Framework\BaseTestCase`（项目模式）。
- **Container 生命周期**：Model 操作通过 `Container::save()` 提交、`Container::rollback()` 回滚。ViewAbstract 在非测试环境中自动调用 `Container::save()`。测试的 setUp/tearDown 中必须调用 `Container::rollback()` 清理。
- **Response 格式**：Bloom View 返回 `{"data": ..., "msg": "success", "code": 200}`，不是 Laravel 默认的 `{"data": {...}}` 或 Symfony 的 `{"data": {...}, "error": {...}}`。curl 验证命令的 jq 断言必须匹配此结构。
- **`php artisan route:list`** 是路由的唯一真相来源，绝不猜测路由路径。
- `./vendor/bin/framework codegen` 从 markdown 文档生成代码，改动 Model 定义后需要重新生成并运行 `./vendor/bin/framework updatePhpunitDb`。
- Bloom Model 使用自定义 ID 生成器（`IdGeneratorAbstract`），不是数据库自增。测试中需要确保 `id_generator` 表可访问。
- `./vendor/bin/phplint` 需要配置文件 `phplint.yml` 或在 `composer.json` 的 `scripts` 节中配置。
