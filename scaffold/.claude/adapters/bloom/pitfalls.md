# Bloom Framework Verification Pitfalls

Bloom Framework (基于 Laravel) 特定的验证命令设计坑。通用 shell 坑见 `../verification-pitfalls.md`。

## Format
Each entry: `- <date>: <problem> — wrong → correct`

## Entries

- Bloom View 响应格式为 `{"data": ..., "msg": "success", "code": 200}`，不是 Laravel 默认的 `{"data": {...}}` — curl 验证命令的 jq 断言必须匹配 `.data`、`.msg`、`.code` 三个顶层键，不能断言 `.error` 字段。
- `.env.phpunit` 是测试专用环境文件，`./vendor/bin/phpunit` 通过 bootstrap 中的 `loadEnvironmentFrom('.env.phpunit')` 加载 — 验证命令依赖数据库时，必须确认 `.env.phpunit` 存在且 `DB_DATABASE` 指向测试库。
- `Container::save()` 在所有 Model 变更后必须调用，否则数据不会写入数据库和缓存。测试脚本如果调用了 `curl` 触发 API，需要在测试 tearDown 中确认 rollback 已执行。
- `./vendor/bin/framework updatePhpunitDb` 需要在运行 Model 测试之前执行，用于同步数据库 schema — 新的验证命令不应跳过此步骤。
- `./vendor/bin/phplint` 的使用方式不同于 `php -l`，它需要配置文件（`phplint.yml` 或 `composer.json` 中的 `scripts.phplint`）。不要在验证命令中直接用 `php -l` 代替。
- Bloom Model 测试中 `mockData()` / `mockField()` 依赖 `id_generator` 表和测试数据库表已清空 — 验证命令需要先 `TRUNCATE` 相关测试表或确认 `clearTestEnv()` 已执行。
- Model codegen 生成的代码不应该直接修改 — 修改应通过编辑 markdown 文档并重新 `codegen` 完成。对生成文件的改动会在下次 codegen 时丢失。
- Bloom 缓存使用 Redis + APCu 双层缓存 — 验证命令中如果需要确认数据一致性，必须同时清除两层缓存（`Common::getLocalCacheClient()->flush()` + `Common::getCacheClient()->flush()`）再读取。
- `Find::whereIn()` 传入 `['testId', 'type']` 联合主键格式时，value 必须是每个元素包含所有联合键的数组 — curl 验证命令发送的请求参数必须匹配此格式。
- `php artisan route:list` 输出格式因 Laravel 版本不同（10 vs 11）而异 — 不解析固定列位置的 table 输出。Laravel 11+ 使用 `php artisan route:list --json`。
