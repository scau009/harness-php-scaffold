# Verification Conventions

所有 skill 在设计和执行验证时必须遵循的统一约定。本文档是唯一权威来源。

## 退出码约定

| 命令 | 退出码 0 含义 | 退出码非 0 含义 |
|------|--------------|-----------------|
| `{{TEST_CMD}}` | 全部测试通过 | 有测试失败或错误 |
| `{{FORMAT_CMD}} --dry-run` | 无需修复 | 有文件需要修复 |
| `{{STATIC_ANALYSIS_CMD}}` | 无错误 | 有静态分析错误 |
| `grep -q pattern file` | 匹配到 | 未匹配到 |
| `{{LINT_CMD}}` | 语法正确 | 语法错误 |

> 框架特定命令（如数据库 schema 验证、路由调试等）的退出码约定见 `.claude/adapters/<framework>/verification-cheatsheet.md`。

## Shell 脚本约定

### 聚合报告脚本（verify.sh / integration-verify）

```bash
#!/bin/bash
set -o pipefail  # 管道中任一命令失败则整体失败
# 不使用 set -e —— 每条命令独立判定，聚合 PASS/FAIL

run_and_check() {
    local desc="$1"
    shift
    local output
    output=$("$@" 2>&1)
    local code=$?
    if [ "$code" -eq 0 ]; then
        echo "✅ PASS: $desc"
        PASS=$((PASS + 1))
    else
        echo "❌ FAIL: $desc (exit=$code)"
        echo "   $output" | head -5
        FAIL=$((FAIL + 1))
    fi
}
```

### 任务级脚本（单任务验证，fail-fast）

```bash
#!/bin/bash
set -eo pipefail  # 任一命令失败即中止，管道中任一命令失败也中止
```

### 管道到 tee 时取脚本退出码

```bash
# 正确：用 PIPESTATUS[0] 取管道第一个命令（脚本）的退出码
bash /tmp/verify.sh 2>&1 | tee artifacts/verify.log
VERIFY_EXIT=${PIPESTATUS[0]}

# 错误：$? 取的是 tee 的退出码（永远是 0）
# VERIFY_EXIT=$?   ← 有 bug，不要用
```

### 直接重定向（替代方案，不需要 PIPESTATUS）

```bash
bash /tmp/verify.sh > artifacts/verify.log 2>&1
VERIFY_EXIT=$?  # 这里直接取没问题，因为没有管道
```

## 按变更类型的强制验证模式

设计验证命令时，必须根据任务涉及的变更类型，遵循对应的强制验证模式。每个模式中的检查项为 **必选项**（MUST），不可跳过或降级。一个任务涉及多种变更类型时，所有适用的模式都必须覆盖。

验证命令中涉及的真实值（表名、列名、路由路径、字段名、状态码等）必须从实际代码或 schema 中提取，严禁猜测。

### HTTP API（新增/修改路由）

任何涉及 HTTP API 端点新增、修改、或行为变更的任务，其 verification 数组必须包含以下全部检查：

| # | 检查项 | 必须判定 |
|---|--------|----------|
| 1 | 成功响应状态码 | `http_code` 精确等于预期值（200/201/204 等） |
| 2 | 响应 Body 关键字段 | 用 `jq -e` 断言核心字段存在且值正确 |
| 3 | 必填参数缺失时的错误响应 | 省略必填字段，返回 4xx |
| 4 | 无效输入时的错误响应 | 传入非法值（空字符串、超长、错误类型），返回 4xx |

```bash
# 正确示例：4 项全部覆盖

# 1. 成功状态码
EXPECTED=201
ACTUAL=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE_URL/api/users" \
  -H 'Content-Type: application/json' \
  -d '{"name":"test","email":"t@t.com"}')
[ "$ACTUAL" -eq "$EXPECTED" ]

# 2. Body 关键字段
curl -s -X POST "$BASE_URL/api/users" \
  -H 'Content-Type: application/json' \
  -d '{"name":"test","email":"t@t.com"}' | jq -e '.data.id'

# 3. 缺必填字段 → 422
curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE_URL/api/users" \
  -H 'Content-Type: application/json' \
  -d '{}' | grep -qE '400|422'

# 4. 无效输入 → 422
curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE_URL/api/users" \
  -H 'Content-Type: application/json' \
  -d '{"name":"","email":"not-an-email"}' | grep -qE '400|422'
```

### 数据库（表结构变更 / 数据迁移 / 查询逻辑）

任何涉及数据库 DDL、DML、或查询逻辑变更的任务，其 verification 数组必须包含以下检查：

| # | 检查项 | 必须判定 |
|---|--------|----------|
| 1 | Schema 生效 | 表/列/索引确实存在，类型、nullable、默认值正确 |
| 2 | 数据正确性 | 关键行的值符合预期（用 `SELECT` + `grep` 或 `diff`） |
| 3 | 约束生效 | 尝试违规写入，必须被数据库拒绝（退出码非 0） |

```bash
# 正确示例：3 项全部覆盖

# 1. Schema 生效（列存在 + 类型正确）
{{DB_CLI}} -e "SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='{{DB_NAME}}' AND TABLE_NAME='users' AND COLUMN_NAME='email'" | grep -q 'email'

# 2. 数据正确性（迁移后数据完整）
{{DB_CLI}} -e "SELECT email FROM users WHERE id=1" | grep -q 'expected@example.com'

# 3. 约束生效（唯一约束拒绝重复插入）
! {{DB_CLI}} -e "INSERT INTO users (email) VALUES ('expected@example.com')" 2>&1
```

> `{{DB_CLI}}` 和 `{{DB_NAME}}` 的具体值见 `.claude/adapters/<framework>/verification-cheatsheet.md`。如框架适配器未定义，使用项目 `DATABASE_URL` 解析。

### 业务逻辑 / 服务层（无 HTTP 面、无 DB 面）

纯逻辑层（Service 类、Domain 模型、工具函数）通过框架测试命令验证：

| # | 检查项 | 必须判定 |
|---|--------|----------|
| 1 | 相关测试通过 | 使用项目测试命令筛选相关测试类/方法 |
| 2 | 边界条件覆盖 | 确保边界输入的测试存在并通过 |

```bash
# 1. 相关测试通过
{{TEST_CMD}} --filter=<RelatedTestClass>

# 2. 边界测试通过（如存在）
{{TEST_CMD}} --filter=<RelatedEdgeCaseTest>
```

> `{{TEST_CMD}}` 的具体值见 `.claude/adapters/<framework>/verification-cheatsheet.md`。

### CLI 命令（新增/修改控制台命令）

| # | 检查项 | 必须判定 |
|---|--------|----------|
| 1 | 命令存在且可执行 | `{{CONSOLE}} list` 输出包含命令名 |
| 2 | 正常输入产生预期输出 | 运行命令，断言 stdout/stderr 和退出码 |
| 3 | 异常输入产生友好错误 | 缺参数或非法参数，退出码非 0 + stderr 有内容 |

```bash
# 1. 命令已注册
{{CONSOLE}} list | grep -q 'app:my-command'

# 2. 正常执行
{{CONSOLE}} app:my-command --arg=value | grep -q 'Expected output'

# 3. 缺参数报错
! {{CONSOLE}} app:my-command 2>&1 >/dev/null | grep -q '.'
```

> `{{CONSOLE}}` 的具体值见 `.claude/adapters/<framework>/verification-cheatsheet.md`。

### 配置文件 / 环境变量

| # | 检查项 | 必须判定 |
|---|--------|----------|
| 1 | 配置键存在 | `grep` 或工具读取配置文件 |
| 2 | 配置值可解析 | 应用能正确读取（如 `{{CONSOLE}} debug:config`） |

```bash
# 1. 配置键存在
grep -q '<key>' <config-file>

# 2. 应用可解析
{{CONSOLE}} debug:config <bundle> | grep -q '<expected_value>'
```

### 反模式：验证模式选择错误

以下情况视为 Level 1 反模式（🛑 暂停，报告用户）：

| 错误 | 示例 |
|------|------|
| HTTP API 变更但缺少 curl 验证 | 新增 POST 路由，验证命令只跑单元测试，没有真正发 HTTP 请求 |
| 数据库变更但缺少 SQL 验证 | 新增 migration，验证命令只检查 migration 文件存在，不检查 schema/数据 |
| 用测试命令代替端到端验证 | 声称"测试通过了所以 API 肯定没问题" |

---

## 三级预检协议

feature-implement 在执行任务验证命令前，必须按三级分类检查每条命令：

### Level 1 — 反模式（🛑 暂停，报告用户，禁止自行修正）

| 反模式 | 检测方式 | 示例 |
|--------|----------|------|
| 手动步骤 | 命令含 `手动`/`manual`/`浏览器` | `# 手动 curl 测试各端点` |
| 占位符/TODO | 命令含 `请参见`/`TODO`/`⚠️` | `请参见 verify.sh 中对应的验证步骤` |
| 只输出不判定 | 纯 echo/printf 语句 | `echo "检查输出是否正确"` |
| 空验证 | 验证方式为空或仅为注释 | `<!-- TODO -->` |

### Level 2 — 事实性错误（🔧 允许修正，记录审计追踪）

| 错误类型 | 检测方式 | 修正原则 |
|----------|----------|----------|
| 猜测 bundle/config alias | 命令中引用了不存在的 alias | 用 CLI 帮助查出真实 alias |
| 路径/文件名错误 | 文件不存在或 lint 报错 | 核对实际文件路径后修正 |
| API 路由错误 | 路由表无匹配 | 用真实路由路径替换 |
| 端口/主机错误 | 连接被拒绝 | 匹配项目实际端口 |

修正必须记录在 artifact 文件头部。

**重要**：同一条命令连续 2 次被修正 → 升级为 Level 1 处理。严禁借"Level 2 修正"之名降低验收标准。

### Level 3 — 逻辑性差异（🟡 备注，不暂停）

断言过宽/过严、验证范围过大。在 artifact 头部追加 `# ⚠️ VERIFICATION NOTE: <具体问题>`，任务完成后汇总报告用户。

## 3 轮修复循环

所有 implementation skill 共享的修复循环模式：

```
验证失败
    ↓
分析 artifact 中的失败输出 → 定位问题根因
    ↓
修改代码 → 重新运行质量门禁 → 重新验证（覆盖写入 artifact）
    ↓
仍失败且 < 3 轮 → 回到分析
    ↓
3 轮仍未通过 → 暂停，artifact 保留最后一轮失败日志
    ↓
向用户清晰说明：
  - 哪个验收标准失败
  - 已尝试的修复方式
  - artifact 文件路径
  - 建议的下一步
```

- 每轮修复聚焦于失败输出的具体信息，不要猜测
- 每轮修复后按顺序重新运行：质量门禁 → 验证

## 硬性规则

日志中如有 `[critical]`、`Error`、`exception`、`stack trace` 等字样，即使退出码意外为 0 也视为失败。禁止用"功能实际可工作"为由跳过验证失败。

## 制品位置约定

| Skill | 制品路径 |
|-------|----------|
| feature-implement | `docs/features/<name>/tasks/artifacts/<NN>-<name>.log` |
| bug-fixer | `docs/bugs/<name>/artifacts/verify.log` |
| refactor-expert | `docs/refactors/<name>/artifacts/baseline.log` `verify.log` `metrics.diff` |

## 框架适配器

框架/语言特定的验证命令速查表位于 `.claude/adapters/<framework>/verification-cheatsheet.md`。

验证命令设计时：
1. 先查阅本文件的通用约定（退出码、shell 模式、预检协议）
2. 再查阅对应框架适配器的命令速查表
3. 框架适配器的内容优先级低于本文件 —— 如有冲突，以本文件为准
