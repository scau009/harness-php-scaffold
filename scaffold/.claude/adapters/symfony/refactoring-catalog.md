# Symfony/PHP Refactoring Catalog

PHP/Symfony 项目特定的重构手法。通用重构目录（Method-Level、Class-Level、Conditional Logic、Data）见 `refactor-expert/SKILL.md` 内建参考。

## PHP / Symfony-Specific

| 手法 | 场景 | 操作 |
|------|------|------|
| **Extract Service from Controller** | Controller 包含业务逻辑 | 将逻辑提取到 Service 类，Constructor Injection |
| **Introduce DTO** | 数组在层间传递作为数据结构 | 创建 `readonly class` DTO 替代关联数组 |
| **Replace Service Locator with DI** | `$container->get()` 获取依赖 | 改为 Constructor Injection |
| **Extract Value Object** | 标量值有业务含义和约束 | 创建 `readonly class` 或 `enum` |
| **Replace string with Backed Enum** | 字符串常量表示固定选项集 | 改用 PHP 8.1+ backed enum |
| **Extract Adapter** | Service 直接依赖外部 API/库 | 提取接口 + Adapter 实现隔离外部依赖 |

## PHP-Specific Code Smells

| 坏味道 | 指标 | 优先重构手法 |
|--------|------|--------------|
| `declare(strict_types=1)` 缺失 | 文件未声明严格类型 | 添加声明 |
| Service Locator 反模式 | `$container->get()` 在类内部使用 | Replace Service Locator with DI |
| 关联数组作 DTO | array 在 Controller/Service 间传递结构化数据 | Introduce DTO |
| 字符串类型码 | 用 `'active'`/`'pending'` 等字符串表示状态 | Replace with Backed Enum |
| 裸露的 EntityManager | Service 直接依赖 `EntityManagerInterface` | Extract Repository Interface |
