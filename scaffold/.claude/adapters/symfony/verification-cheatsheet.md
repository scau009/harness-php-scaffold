# Symfony Verification Cheat Sheet

Symfony 框架特定验证命令速查表。设计验证命令时与本文件对照。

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
