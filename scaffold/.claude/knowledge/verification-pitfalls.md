# Verification Pitfalls

Lessons learned about verification command design. Read this before designing verification commands for new tasks.

## Format
Each entry: `- <date>: <problem> — wrong → correct`

## Generic Shell Pitfalls

- `set -e` in verification scripts causes the first failure to abort silently. For aggregate pass/fail reporting, use `set -o pipefail` without `set -e`, and check exit codes individually.
- `grep -q` returns 1 when no match — in a `set -e` script this will abort. Use `grep -q pattern || true` or avoid `set -e` when using grep for checks.
- `bash script.sh 2>&1 | tee log; VERIFY_EXIT=$?` captures tee's exit code (always 0), not the script's — use `VERIFY_EXIT=${PIPESTATUS[0]}` instead.
- `set -e` without `pipefail` in task verification scripts — a command in the middle of a pipeline that fails won't abort. Task-level scripts should use `set -eo pipefail`.
- Database-dependent verification commands require the database to exist first. Verification commands that depend on DB state must include a pre-check or creation step.

## Verification Mode Selection Pitfalls

- HTTP API 变更但验证命令只用单元测试覆盖，缺少 curl 端到端请求 → 测试通过不代表 API 真的可调用。新增/修改路由的验证必须包含 curl。
- 数据库 migration 或查询逻辑变更，验证命令只检查 migration 文件存在或测试通过，不检查实际 schema/数据 → 必须直接用 SQL 查询数据库确认。
- 验证命令中猜测接口路径、JSON 字段名、数据库列名 → 必须从实际代码（路由定义、Entity 属性、Schema 文件）中提取，不得编造。
- 用 `echo "manual check needed"` 或"请手动验证"代替可执行命令 → 每条验证命令必须自动判定退出码，不能留人工步骤。

## Framework-Specific Pitfalls

Framework-specific pitfalls are documented in `.claude/adapters/<framework>/pitfalls.md`. When adding a new entry, determine whether it's a generic shell issue (add here) or a framework-specific issue (add to the adapter).
