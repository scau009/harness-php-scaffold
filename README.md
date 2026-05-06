# create-harness-php

Interactive CLI to scaffold Claude Code harness engineering practices into any PHP project.

## What it does

Installs a complete harness system into your PHP project:

- **5 skills**: feature-analyzer, feature-implement, bug-fixer, refactor-expert, roadmap
- **Knowledge base**: code-quality-gate, verification-conventions, verification-pitfalls, knowledge-base-protocol
- **Quality gate**: format → static analysis → comment check, with 3-round fix loop
- **Artifact tracking**: all verification outputs → `docs/` directory
- **Exit-code driven**: every verification command uses exit codes, never output interpretation

## Usage

```bash
npx create-harness-php
```

Runs interactively. Detects your framework (Symfony/Laravel/Slim/none) from `composer.json` and pre-fills defaults.

### Non-interactive / CI

Pipe answers through stdin:

```bash
printf 'symfony\nsrc/\n\n\n\n\n\n\n\n\n\n\nY\n' | npx create-harness-php
```

## Framework support

| Framework | Status | Adapter |
|-----------|--------|---------|
| Symfony | Full | `symfony/` adapter (verification cheatsheet, refactoring catalog, pitfalls) |
| Laravel | Planned | — |
| Slim | Planned | — |
| No framework | Partial | Generic conventions, no framework-specific adapter |

## Adopting into existing projects

The CLI detects an existing project and offers incremental adoption levels:

- **L1 (minimal)** — knowledge base + quality gate only
- **L2 (standard)** — L1 + all skills
- **L3 (full)** — overwrite CLAUDE.md with template

See [ADOPT.md](ADOPT.md) for manual (non-CLI) adoption steps.

## Customization

After installation, edit these files:

| File | What to customize |
|------|-------------------|
| `CLAUDE.md` | Tech stack, commands, project-specific conventions |
| `.claude/knowledge/codebase-reality.md` | Real architectural decisions discovered during development |
| `.claude/knowledge/bug-patterns.md` | Bug patterns specific to your project |
| `.claude/settings.json` | Permissions and hooks for your environment |

See [CUSTOMIZE.md](CUSTOMIZE.md) for all placeholder references.

## Skills overview

| Trigger phrase | Skill | Output |
|---------------|-------|--------|
| "Build X", "Add feature Y" | **feature-analyzer** | `docs/features/<name>/` — REQUIREMENT.md + tasks + verify.sh |
| "Implement tasks for X" | **feature-implement** | Implements tasks one-by-one, verify-fix loops, commits per task |
| "Bug: ...", "X is broken" | **bug-fixer** | `docs/bugs/<name>/` — BUG.md → Plan subagent → fix → verify → commit |
| "Refactor X", "Too big" | **refactor-expert** | `docs/refactors/<name>/` — analysis → stepwise transform → commit |
| Manual | **roadmap** | Appends dated entry to ROADMAP.md |

## Requirements

- Node.js >= 18 (for ESM support)
- Git
- PHP project with `composer.json`