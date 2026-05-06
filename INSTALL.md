# INSTALL.md — 新项目安装指南

将 harness-php-scaffold 安装到一个全新的 PHP 项目中。**推荐使用 CLI 自动安装**：

```bash
npx create-harness-php
```

## CLI 安装（推荐）

```bash
npx create-harness-php
```

交互式 CLI 会自动：
- 检测框架（Symfony/Laravel/Slim/none）
- 预填默认命令
- 复制所有脚手架文件到正确位置
- 填写占位符

## 手动安装（备用）

如需手动安装：

### Step 1: 复制脚手架

```bash
SCAFFOLD=/path/to/harness-php-scaffold/scaffold

cp -r $SCAFFOLD/.claude ./
cp $SCAFFOLD/CLAUDE.md.template ./CLAUDE.md
cp $SCAFFOLD/ROADMAP.md.template ./ROADMAP.md
cp $SCAFFOLD/docs/ ./docs/
```

### Step 2: 填写 CLAUDE.md 占位符

打开 `CLAUDE.md`，逐一替换 `{{PLACEHOLDER}}` 标记。详见 `CUSTOMIZE.md`。

### Step 3: 安装框架适配器

```bash
# Symfony
cp .claude/adapters/symfony/verification-cheatsheet.md .claude/knowledge/
cp .claude/adapters/symfony/refactoring-catalog.md .claude/knowledge/
cp .claude/adapters/symfony/pitfalls.md .claude/knowledge/
```

### Step 4: 初始化知识库

```bash
# 将模板重命名为正式文件
mv .claude/knowledge/codebase-reality.md.template .claude/knowledge/codebase-reality.md
mv .claude/knowledge/bug-patterns.md.template .claude/knowledge/bug-patterns.md
```

### Step 5: 配置 settings.json

```bash
cp .claude/settings.json.template .claude/settings.json
# 编辑 settings.json，替换 {{PLACEHOLDER}} 为实际命令
```

### Step 6: 验证安装

```bash
# 确认所有文件存在
ls .claude/skills/
ls .claude/knowledge/
ls docs/
```

## 安装后

- 项目现在支持全部 5 个 skill
- 每次迭代完成后，roadmap skill 会自动记录到 ROADMAP.md
- 知识库文件（codebase-reality.md、bug-patterns.md）会在使用过程中逐步填充
