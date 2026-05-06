# Docs Directory Convention

This directory stores all analysis, planning, and verification artifacts produced by harness skills.

## Structure

```
docs/
├── features/                  # Feature work (feature-analyzer → feature-implement)
│   └── <feature-name>/
│       ├── REQUIREMENT.md     # Requirement specification
│       ├── tasks/             # Task breakdown
│       │   ├── README.md      # Task index with status tracking
│       │   ├── artifacts/     # Verification outputs (per task)
│       │   ├── 01-<task>.md
│       │   └── ...
│       └── verify.sh          # Integration verification script
├── bugs/                      # Bug fixes (bug-fixer)
│   └── <bug-name>/
│       ├── BUG.md             # Bug analysis
│       ├── fix-plan.md        # Fix strategy from Plan subagent
│       └── artifacts/         # Verification outputs
└── refactors/                 # Refactoring (refactor-expert)
    └── <refactor-name>/
        ├── ANALYSIS.md        # Code smell analysis
        ├── REFACTOR_PLAN.md   # Step-by-step transformation plan
        └── artifacts/         # Baseline, verification, metrics
```

## Naming Convention

- `<feature-name>`, `<bug-name>`, `<refactor-name>`: kebab-case, 简短描述性
- 任务文件: `NN-<task-slug>.md`，NN 为两位数字，slug 为 kebab-case
- 制品文件: 按 skill 约定命名（如 `<NN>-<name>.log`, `verify.log`, `baseline.log`）

## Lifecycle

1. **feature-analyzer** 创建 `docs/features/<name>/` 目录及 REQUIREMENT.md、tasks/、verify.sh
2. **feature-implement** 填充 `tasks/artifacts/` 并在 README.md 中更新状态
3. **bug-fixer** 创建 `docs/bugs/<name>/` 目录及 BUG.md、fix-plan.md、artifacts/
4. **refactor-expert** 创建 `docs/refactors/<name>/` 目录及 ANALYSIS.md、REFACTOR_PLAN.md、artifacts/
5. **roadmap** 读取以上目录生成 ROADMAP.md 条目

## Artifacts

所有 `artifacts/` 目录内容为自动生成的验证输出，不应手动编辑。内容随每次验证运行覆盖写入。
