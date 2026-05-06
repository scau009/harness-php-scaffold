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

## Framework-Specific Pitfalls

Framework-specific pitfalls are documented in `.claude/adapters/<framework>/pitfalls.md`. When adding a new entry, determine whether it's a generic shell issue (add here) or a framework-specific issue (add to the adapter).
