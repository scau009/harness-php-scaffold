# ADOPT.md — 已有项目增量采用指南

将 harness-php-scaffold 的工作流实践引入一个**已有**项目。核心原则：**只追加，不覆盖；只新增，不删除**。

有两种方式：**CLI 自动** 或 **手动逐文件合并**。

## CLI 自动（推荐）

```bash
npx create-harness-php
```

CLI 会检测 `composer.json`，判断你已有 CLAUDE.md，提供三个增量级别。

## 手动采用

适用于离线环境或需要更精细控制的情况。

### 复制知识库文件

```bash
SCAFFOLD=/path/to/harness-php-scaffold/scaffold

# 覆盖通用知识库文件（这些文件已参数化，可直接覆盖）
cp $SCAFFOLD/.claude/knowledge/code-quality-gate.md .claude/knowledge/
cp $SCAFFOLD/.claude/knowledge/verification-conventions.md .claude/knowledge/
cp $SCAFFOLD/.claude/knowledge/verification-pitfalls.md .claude/knowledge/
cp $SCAFFOLD/.claude/knowledge/knowledge-base-protocol.md .claude/knowledge/

# 初始化空模板（如果不存在）
cp -n $SCAFFOLD/.claude/knowledge/codebase-reality.md.template .claude/knowledge/codebase-reality.md
cp -n $SCAFFOLD/.claude/knowledge/bug-patterns.md.template .claude/knowledge/bug-patterns.md
```

### 合并 CLAUDE.md

**不要替换**已有的 CLAUDE.md。只追加缺失的章节：

1. 检查是否已有 `## Code Quality Gate` 章节 → 如无，追加：
   ```markdown
   ## Code Quality Gate
   Format → static analysis → comment check. Defined in `.claude/knowledge/code-quality-gate.md`.
   ```

2. 检查是否已有 `## Verification` 章节 → 如无，追加：
   ```markdown
   ## Verification
   Exit codes, shell patterns, 3-round fix loop, hard-fail rules. Defined in `.claude/knowledge/verification-conventions.md`.
   ```

3. 如有框架（Symfony），添加框架验证速查表引用到 Verification 章节：
   ```markdown
   Framework-specific verification patterns: `.claude/knowledge/verification-cheatsheet.md`
   ```

### 复制 skills

```bash
SCAFFOLD=/path/to/harness-php-scaffold/scaffold

# 安全复制：不覆盖已有 skill
cp -rn $SCAFFOLD/.claude/skills/* .claude/skills/
```

### 添加框架适配器（如使用 Symfony）

```bash
cp -r $SCAFFOLD/.claude/adapters/symfony/ .claude/adapters/symfony/
```

## 文件合并策略速查表

| 脚手架文件 | 目标已存在 | 目标不存在 |
|-----------|-----------|-----------|
| `skills/*/SKILL.md` | 跳过（保留用户版本） | 直接复制 |
| `knowledge/code-quality-gate.md` | 覆盖（通用文件） | 直接复制 |
| `knowledge/verification-conventions.md` | 覆盖（通用文件） | 直接复制 |
| `knowledge/verification-pitfalls.md` | 合并条目（保留已有，追加新） | 直接复制 |
| `knowledge/codebase-reality.md` | 不覆盖（项目特定） | 复制模板 |
| `knowledge/bug-patterns.md` | 不覆盖（项目特定） | 复制模板 |
| `adapters/<framework>/*` | 合并条目 | 直接复制 |
| `settings.json` | 手动合并数组/对象 | 复制模板 |
| `CLAUDE.md` | 逐章节对比，只追加缺失 | 复制模板 |

## 验证采用结果

```bash
ls .claude/skills/feature-analyzer/SKILL.md \
   .claude/skills/feature-implement/SKILL.md \
   .claude/skills/bug-fixer/SKILL.md \
   .claude/skills/refactor-expert/SKILL.md \
   .claude/skills/roadmap/SKILL.md \
   .claude/knowledge/code-quality-gate.md \
   .claude/knowledge/verification-conventions.md && echo "✅ Adoption complete"
```
