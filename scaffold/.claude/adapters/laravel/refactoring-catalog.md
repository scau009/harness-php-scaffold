# Laravel/PHP Refactoring Catalog

PHP/Laravel 项目特定的重构手法。通用重构目录（Method-Level、Class-Level、Conditional Logic、Data）见 `refactor-expert/SKILL.md` 内建参考。

## PHP / Laravel-Specific

| 手法 | 场景 | 操作 |
|------|------|------|
| **Extract Service from Controller** | Controller 包含业务逻辑 | 将逻辑提取到 `app/Services/` 下的 Service 类，Constructor Injection |
| **Introduce Form Request** | Controller 中有手动验证逻辑 | 提取到 `php artisan make:request XRequest` |
| **Introduce Action** | Controller/Service 中复杂的单一操作 | 提取到 `app/Actions/` 下的 invokable class |
| **Replace Facade with DI** | `Cache::get()` / `Log::info()` 等 Facade 调用 | 改用 Constructor Injection + Contract 接口 |
| **Extract Value Object** | 标量值有业务含义和约束 | 创建 `readonly class` 或 PHP 8.1+ `enum` |
| **Extract Repository** | Model 查询散落在 Controller/Service 中 | 提取到 `app/Repositories/` 接口 + `app/Repositories/Eloquent/` 实现 |
| **Replace Raw SQL with Eloquent** | 字符串拼接 SQL（`DB::raw()` / `DB::select()`） | 改用 Eloquent Builder 或 Query Builder |
| **Introduce DTO** | 关联数组在层间传递作为数据结构 | 创建 `readonly class` DTO 替代关联数组 |

## Laravel-Specific Code Smells

| 坏味道 | 指标 | 优先重构手法 |
|--------|------|--------------|
| Fat Controller | 单个 Controller 方法 > 20 行或包含业务逻辑 | Extract Service from Controller |
| Facade 滥用 | Facade 调用超过类方法总数的 30% | Replace Facade with DI |
| `declare(strict_types=1)` 缺失 | 文件未声明严格类型 | 添加声明 |
| Eloquent 查询在 Blade 视图中 | `@php` 块中包含 `Model::where()` | Extract into Controller/Service via eager loading |
| 裸露的 `DB::` Facade | Service 层直接使用 `DB::raw()` / `DB::select()` | Replace Raw SQL with Eloquent |
| 魔术属性依赖 | `$model->relation` 触发 N+1 隐式查询 | 添加 `->load()` 或 `->with()` 的显式 eager loading |
| 未类型化的 Closure | 路由/中间件 Closure 无参数类型声明 | 提取为 invokable Controller 并添加类型声明 |
| API Resource 缺失 | Controller 直接返回 Model/Collection | 使用 `php artisan make:resource` 创建 API Resource |

## Common Laravel Refactoring Commands

| 操作 | Artisan 命令 |
|------|-------------|
| 生成 Form Request | `php artisan make:request StoreXRequest` |
| 生成 Action | `php artisan make:class Actions/DoX` |
| 生成 Resource | `php artisan make:resource XResource` |
| 生成 Service | `php artisan make:class Services/XService` |
| 生成 Enum | `php artisan make:enum Enums/XStatus` |
| 生成 Interface | `php artisan make:interface Contracts/XRepository` |
