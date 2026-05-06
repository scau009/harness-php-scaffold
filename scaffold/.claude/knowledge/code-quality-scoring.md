# Code Quality Scoring

每个 feature 完成后自动计算 0-100 的代码质量评分。评分脚本路径在项目 CLAUDE.md 中定义。

## 评分维度

| # | 维度 | 满分 | 工具 | 计算方式 |
|---|------|------|------|----------|
| 1 | Static Analysis | 25 | `{{STATIC_ANALYSIS_CMD}}` (JSON 输出) | `max(0, 25 - errorCount * 3)` |
| 2 | Code Formatting | 15 | `{{FORMAT_CMD}} --dry-run` (JSON 输出) | 0 files=15, 1=12, 2-3=8, 4-5=4, >5=0 |
| 3 | Test Quality | 20 | `{{TEST_CMD}}` exit code + output | All pass=20, 1 fail=10, 2+=0, no tests=5 |
| 4 | Code Structure | 20 | AST 扫描 `{{SRC_DIR}}` | `max(0, 20 - violations * 2)` |
| 5 | Comment Completeness | 20 | Docblock 检测 | `floor(coverage * 20)` |

### Dimension 1: Static Analysis

- 运行静态分析工具，输出 JSON 格式
- 统计所有文件中的错误总数
- 每个错误扣 3 分，最低 0 分

### Dimension 2: Code Formatting

- 运行格式化工具 dry-run，输出 JSON 格式
- 统计有非空 diff 的文件数
- 扣分规则：0 files=15, 1 file=12, 2-3 files=8, 4-5 files=4, >5 files=0

### Dimension 3: Test Quality

- 运行测试套件
- 解析退出码和输出，判定通过/失败/无测试
- 如无测试文件，得 5 分（存在但无覆盖）

### Dimension 4: Code Structure

扫描源码目录下所有文件，检测以下违规：

| 违规类型 | 阈值 |
|----------|------|
| Long Method | 方法 > 30 行（不含空行和纯注释行） |
| Large Class | 类 > 300 行 |
| Long Parameter List | 方法参数 > 4 个 |
| Deep Nesting | 嵌套深度 > 3 层 |

每个违规扣 2 分，最低 0 分。

### Dimension 5: Comment Completeness

扫描源码目录下所有文件，检查：

- 类/接口/trait 是否有 docblock
- 公共方法是否有 docblock（需包含 `@param` 和 `@return` 标签，如适用）

覆盖率 = 有 docblock 的检查点 / 总检查点。得分 = `floor(coverage * 20)`。

## 阈值与行为

| 评分 | 退出码 | 行为 |
|------|--------|------|
| >= 80 | 0 | 质量达标，继续最终提交 |
| < 80 | 2 | 质量不达标，自动触发 refactor-expert |
| 脚本错误 | 1 | 内部错误，检查日志 |

## 自动重构规则

1. **触发条件**: 评分 < 80 时自动调用 refactor-expert
2. **重构范围**: 仅限于评分报告中低分维度标记的文件和方法
3. **单次尝试**: 一轮重构完成后重新评分。如仍 < 80，报告用户并向用户提交对比，不进行二次自动重构
4. **不阻塞发布**: 重构后评分是否达标不影响最终提交

## 制品位置

- 评分 JSON: `docs/features/<name>/tasks/artifacts/quality-score.json`
- 评分日志: `docs/features/<name>/tasks/artifacts/quality-score.log`
- 重构后评分: `docs/refactors/<name>/artifacts/quality-score-after.json`
