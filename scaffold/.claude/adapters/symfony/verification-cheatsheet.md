# Symfony Verification Cheat Sheet

Symfony 框架特定验证命令速查表。设计验证命令时与本文件对照。

## 占位符映射

`verification-conventions.md` 中的通用占位符在 Symfony 项目中的对应值：

| 占位符 | Symfony 值 | 说明 |
|--------|-----------|------|
| `{{TEST_CMD}}` | `php bin/phpunit` | 测试运行器 |
| `{{FORMAT_CMD}}` | `vendor/bin/php-cs-fixer fix` | 代码格式化 |
| `{{STATIC_ANALYSIS_CMD}}` | `vendor/bin/phpstan analyze` | 静态分析 |
| `{{LINT_CMD}}` | `php -l` | 语法检查 |
| `{{CONSOLE}}` | `php bin/console` | Symfony 控制台 |
| `{{DB_CLI}}` | `php bin/console dbal:run-sql` 或 `mysql` | 数据库 CLI（优先用 dbal:run-sql） |
| `{{DB_NAME}}` | 从 `DATABASE_URL` 环境变量或 `doctrine.yaml` 解析 | 数据库名 |
| `{{INSTALL_CMD}}` | `composer install` | 依赖安装 |
| `{{DEV_SERVER_CMD}}` | `symfony server:start` 或 `php -S localhost:8000 -t public/` | 开发服务器 |

> `{{DB_CLI}}` 首选 `php bin/console dbal:run-sql`，因为它复用 Doctrine DBAL 连接配置，无需额外认证。仅在 dbal:run-sql 不可用（如未安装 DoctrineBundle）时回退到 `mysql` 并手动指定 `-u`/`-p`/`-h`/`-D` 参数。`{{DB_NAME}}` 优先用 `php bin/console debug:container --parameter=env(DATABASE_URL) --format=json | jq -r '...' ` 解析，失败时 grep `DATABASE_URL=` .env 文件。

## 退出码约定

| 命令 | 退出码 0 含义 | 退出码非 0 含义 |
|------|--------------|-----------------|
| `php bin/phpunit` | 全部测试通过 | 有测试失败或错误 |
| `vendor/bin/php-cs-fixer fix --dry-run` | 无需修复 | 有文件需要修复 |
| `vendor/bin/phpstan analyze` | 无错误 | 有静态分析错误 |
| `php -l file.php` | 语法正确 | 语法错误 |
| `php bin/console debug:config <alias>` | 配置有效 | 配置错误或 alias 不存在 |
| `php bin/console debug:router` | 路由有效 | 路由错误 |
| `php bin/console doctrine:schema:validate` | Schema 有效 | Schema 与实体不匹配 |

## 按任务类型的验证命令

| 任务类型 | 推荐验证命令 |
|----------|-------------|
| 安装依赖 | `composer show <package> --quiet` |
| 配置组件 | `php bin/console debug:config <从 debug:config --list 获取的真实 alias>` |
| 数据库 | `php bin/console doctrine:database:create` + `doctrine:schema:create --dump-sql` |
| 实体类 | `php -l src/Entity/X.php` + `doctrine:schema:validate` + `grep -q '#\[ORM\Entity' src/Entity/X.php` |
| 服务类 | `php -l src/Service/X.php` + `php bin/phpunit --filter=XTest` |
| 控制器 | `php -l src/Controller/X.php` + `debug:router \| grep "endpoint"` + `php bin/phpunit --filter=XTest` |
| 测试 | `php bin/phpunit --filter=SpecificTestName` |
| QA 全量 | `php-cs-fixer fix --dry-run` + `phpstan analyze` + `php bin/phpunit` |

## 关键注意事项

- `bin/console debug:config --list` 是 Symfony config alias 的唯一真相来源。绝不猜测或编造 alias。例如 `framework.validation` 不是独立 alias，validator 配置在 `framework` 下。
- `doctrine:schema:validate` 需要数据库已存在，验证前确保数据库已创建。
- API 路由通过 controller attributes 注册，实际路径可能与命名习惯不同 —— 始终用 `bin/console debug:router` 确认。
