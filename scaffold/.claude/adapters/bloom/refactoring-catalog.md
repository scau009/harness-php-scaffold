# Bloom Framework Refactoring Catalog

Bloom Framework (基于 Laravel + 自定义 Model/View/SDK 架构) 特定的重构手法。通用重构目录见 `refactor-expert/SKILL.md` 内建参考。

## Bloom Model Architecture

Bloom 的 Model 层分为三层，每一层有明确的职责边界：

```
app/Model/<Domain>/Item/
├── Data.php          # 数据库+缓存封装，不包含业务逻辑
├── Logical.php       # 业务逻辑 + 间接调用 Data
├── LAbstract.php     # Logical 抽象（多 Logical 继承时使用）
└── Find.php          # 查询/搜索操作
```

## PHP / Bloom-Specific

| 手法 | 场景 | 操作 |
|------|------|------|
| **Move Logic from View to Logical** | View 层包含数据变更逻辑 | 将 set/update 操作提取到对应的 Logical 类 |
| **Extract Find Query** | View 或 Logical 中写了裸查询条件 | 封装为 Find 类的条件构建方法 |
| **Extract View Step** | View 的 `run()` 方法过长（> 30 行） | 拆分为独立 View，通过 `newInstance()` 链式组合 |
| **Replace Container::save() in Loop** | 循环中多次 save | 改为批量操作，循环后统一 save |
| **Introduce IdGenerator** | 新 Model 需要自定义 ID 规则 | 继承 `IdGeneratorAbstract`，注册到 `IdGenerator::register()` |
| **Extract SDK** | Controller 直接调用外部 API | 抽取为 SDK 类继承 `SdkAbstract`，使用 `promise()` 支持并发 |
| **Replace Direct DB with Model** | Service/Controller 直接使用 `DB::select()` | 改用 Model Logical 层操作，走缓存+锁机制 |
| **Extract Data Abstract Method** | Data 类中的自定义存取逻辑重复 | 提取为 Data 的 protected method，保持 set/get 简洁 |

## Bloom-Specific Code Smells

| 坏味道 | 指标 | 优先重构手法 |
|--------|------|--------------|
| View `run()` 过长 | 单一 View 的 `run()` 方法 > 50 行 | Extract View Step |
| View 中直接写 SQL/Model set | View 层包含 `Logical::getInstance()->setX()` | Move Logic from View to Logical |
| 缺少 `Container::save()` | API 修改了 Model 但未提交（数据丢失） | 在 View 或 Controller 结束时确认 save 调用 |
| 循环内调用 `Logical::getInstance()` | N+1 问题（每个 ID 单独查） | 改用 `Logical::gets($ids)` 批量查询 |
| `$fillable` 缺失 | Model 字段未在 Data `$fields` 定义 | 在 Data 类的 `getFields()` 方法中声明所有字段 |
| 直接操作 `Data::getInstance()` | 绕过 Logical 层直接操作 Data | 改为通过 Logical 调用 |
| 测试中 `Container::save()` 后未 rollback | 测试间数据污染 | setUp/tearDown 中 `Container::rollback()` |
| SDK 调用未使用 `promise()` | 多个 API 调用串行执行 | 使用 `promise()` + `getResponse()` 并发 |
| 蛇形命名字段未转驼峰 | 数据库 snake_case 直接透出到业务层 | Model 内部自动转换，确保对外接口为 camelCase |

## Common Bloom Refactoring Commands

| 操作 | 命令 |
|------|------|
| 初始化 Model 文档 | `./vendor/bin/framework docgen outputDoc=doc/Model/<Domain>/<Entity>.md` |
| 初始化 View 文档 | `./vendor/bin/framework docgen outputDoc=doc/View/<Domain>/<Entity>.md type=view` |
| 生成代码 | `./vendor/bin/framework codegen inputDoc=doc/<path>.md` |
| 更新测试数据库 | `./vendor/bin/framework updatePhpunitDb` |
| 更新 Model map | `./vendor/bin/framework mapgen` |
| 运行单个 Model 测试 | `./vendor/bin/phpunit --filter=<LogicalName>Test` |
| 运行全部 Model 测试 | `./vendor/bin/phpunit tests/Model` |
| 运行全部 View 测试 | `./vendor/bin/phpunit tests/View` |
