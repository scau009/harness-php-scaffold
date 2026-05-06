# CUSTOMIZE.md — 占位符填写指南

所有 `{{PLACEHOLDER}}` 标记及其含义和示例值。

## CLAUDE.md 占位符

### 必填

| 占位符 | 含义 | Symfony 示例 | Laravel 示例 | 纯 PHP 示例 |
|--------|------|-------------|-------------|------------|
| `{{LANG_VERSION}}` | 语言和版本 | `PHP 8.2+` | `PHP 8.3+` | `PHP 8.2+` |
| `{{FRAMEWORK}}` | 框架和版本 | `Symfony 7.2` | `Laravel 11` | `无框架` |
| `{{SRC_DIR}}` | 源码目录 | `src/` | `app/` | `src/` |
| `{{RUN_PREFIX}}` | 命令执行目录前缀 | `cd app/` | 空（项目根目录） | 空 |
| `{{DEV_SERVER_CMD}}` | 开发服务器启动命令 | `php -S localhost:8000 -t public/` | `php artisan serve` | `php -S localhost:8000` |
| `{{CONSOLE_CMD}}` | CLI/控制台命令 | `php bin/console` | `php artisan` | 空（无框架） |
| `{{TEST_CMD}}` | 测试运行命令 | `php bin/phpunit` | `php artisan test` | `vendor/bin/phpunit` |
| `{{FORMAT_CMD}}` | 代码格式化命令 | `vendor/bin/php-cs-fixer fix` | `vendor/bin/pint` | `vendor/bin/php-cs-fixer fix` |
| `{{STATIC_ANALYSIS_CMD}}` | 静态分析命令 | `vendor/bin/phpstan analyze` | `vendor/bin/phpstan analyze` | `vendor/bin/phpstan analyze` |
| `{{INSTALL_CMD}}` | 依赖安装命令 | `composer install` | `composer install` | `composer install` |
| `{{LINT_CMD}}` | 语法检查命令 | `php -l file.php` | `php -l file.php` | `php -l file.php` |
| `{{ARCHITECTURE_OVERVIEW}}` | 架构概述（自由文本） | 见下方示例 | 见下方示例 | 见下方示例 |
| `{{FRAMEWORK_VERIFICATION_SECTION}}` | 框架验证速查表引用 | 见下方示例 | 见下方示例 | 留空 |

### 可选

| 占位符 | 含义 | 示例 |
|--------|------|------|
| `{{PROXY_ENV}}` | HTTP 代理环境变量（如需要） | `HTTP_PROXY=http://127.0.0.1:6244 HTTPS_PROXY=http://127.0.0.1:6244` |

### ARCHITECTURE_OVERVIEW 示例

**Symfony:**
```markdown
Symfony 7.2 microkernel (`Kernel` + `MicroKernelTrait`) with `FrameworkBundle`, `DoctrineBundle` (ORM), `NelmioApiDocBundle`.

- **Routing**: `#[Route]` attributes — `config/routes.yaml` maps `App\Controller\` → `../src/Controller/`
- **DI**: autowiring enabled; every class under `src/` is a service automatically
- **PHPStan**: level 6 with `phpstan/phpstan-symfony` and `phpstan/phpstan-doctrine`
```

**Laravel:**
```markdown
Laravel 11 with Eloquent ORM, Blade templating, and built-in authentication.

- **Routing**: `routes/api.php` for API routes, `routes/web.php` for web routes
- **DI**: automatic dependency injection via service container
- **PHPStan**: level 6 with `larastan/larastan`
```

**无框架:**
```markdown
Plain PHP 8.2+ with Composer autoloading. No framework.

- **Routing**: Custom front controller in `public/index.php`
- **DI**: Manual constructor injection, no container
- **PHPStan**: level 6
```

### FRAMEWORK_VERIFICATION_SECTION 示例

**Symfony:**
```markdown
Framework-specific verification patterns: `.claude/knowledge/verification-cheatsheet.md`
```

**无框架:**
```markdown
<!-- 无框架特定验证命令 -->
```

## settings.json 占位符

在 `.claude/settings.json.template` 中替换 `{{TEST_CMD}}`、`{{FORMAT_CMD}}`、`{{STATIC_ANALYSIS_CMD}}`、`{{INSTALL_CMD}}` 为实际命令名（不含参数）。

例如 `php bin/phpunit` → 权限匹配 `Bash(php bin/phpunit *)`
