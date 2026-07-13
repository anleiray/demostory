---
phase: 01-terminal-skeleton
verified: 2026-07-13
status: gaps_found
score: 10/14
requirements_checked:
  - INPUT-01
  - INPUT-03
  - STORY-01
  - STORY-02
  - STORY-03
  - STORY-04
  - LIB-01
human_verification:
  - description: 在 Claude Code 中实际运行 /demostory new、list、show
    expected: new 扫描真实仓库并落盘，list/show 在对话中正确展示且不越界
    blocked_by: Claude 服务当前不可用
---

# Phase 01 Verification

## Verdict

**GAPS FOUND.** 三个计划均已执行，计划声明的文件也已落盘；但 Phase 1 的目标是验证真实 Claude Code skill 主链路，而当前只完成了本地静态、解析和文件级演练。此外，代码审查确认两项会破坏安全/可靠性 must-have 的 Critical 缺口。

## Must-have Results

| 类别 | 结果 | 证据 |
|---|---|---|
| `new` 命令协议与落盘格式 | 部分通过 | `SKILL.md` 定义扫描、四键 frontmatter、三段正文和 `.demostory/projects/<slug>/story.md`；真实 Claude Code 调用未执行 |
| 仓库扫描规则 | 通过 | `repo-scan-rules.md` 包含白名单、排除目录、关键词、Top-5 源文件 + Top-2 配置限制 |
| 信息不足提示与中文叙事 | 通过（本地） | 协议和本地 fixture 均包含提示与三段中文叙事；未做真实宿主生成质量 UAT |
| `list` / `show` | 部分通过 | 分发与 reference 完整，本地文件级演练通过；真实对话内输出未执行 |
| 命令集与工具权限 | 通过 | 命令仅 `new/list/show`，`allowed-tools: Read Grep Glob Write`，未授权 Bash/WebFetch |
| slug / 路径边界 | **失败** | 字符串清理可防 `../`，但无法阻止项目目录或 `story.md` 符号链接逃逸；违反“防路径穿越/不读写目录外”must-have |
| 全局安装 | 部分通过 | 临时 HOME 中首次安装与覆盖提示通过；覆盖流程先删除旧目录再复制，复制失败时不可回滚 |
| README | 部分通过 | 章节齐全，但项目本地安装示例把目录复制到自身，无法按文档完成安装 |

## Requirement Traceability

| Requirement | 状态 | 说明 |
|---|---|---|
| INPUT-01 | 部分验证 | 自由文本输入协议存在；真实 Claude Code 输入链路待 UAT |
| INPUT-03 | 部分验证 | list/show 与历史目录结构存在；真实宿主交互待 UAT |
| STORY-01 | 本地通过 | 一句话定位协议与 fixture 存在 |
| STORY-02 | 本地通过 | 故事弧协议与 fixture 存在 |
| STORY-03 | 本地通过 | 情感钩子协议与 fixture 存在 |
| STORY-04 | 本地通过 | 中文与禁用套话规则存在；真实模型输出质量待 UAT |
| LIB-01 | 部分验证 | Markdown + frontmatter 持久化结构存在；路径边界仍有符号链接漏洞 |

## Gaps

### GAP-01 — 文件系统边界可被符号链接绕过（Critical）

`new`、`list`、`show` 只清理文本路径，没有 canonical path、逐段 `lstat` 或 no-follow 机制。`.demostory/projects/<slug>` 或 `story.md` 为符号链接时，Read/Write 可落到仓库外。需要确定性 helper 或等价的不可绕过边界检查，并增加符号链接回归测试。

### GAP-02 — 覆盖安装失败会丢失旧版本（Critical）

安装器确认覆盖后先 `rm -rf "$DEST"`，再 `cp -r`。需要同文件系统暂存、验证、原子替换和失败回滚，并测试复制失败时旧安装保持不变。

### GAP-03 — 文档与序列化协议不一致

- README 项目本地安装命令缺少目标仓库路径，按原文会复制到自身。
- “加入 `.gitignore`”不会影响当前固定 Glob/排除规则。
- `source_files.path` 未规定 YAML 双引号与控制字符转义。
- 离线 fixture 的 `model_version: codex-gpt-5` 不能作为 Claude 宿主身份验证证据。

### GAP-04 — 真实 Claude Code 主链路未验证

Claude 服务当前不可用，因此没有执行真实 `/demostory new/list/show` 会话。修复自动化缺口后，仍需在服务恢复时完成宿主 UAT，才能证明 Phase Goal 中的“在 Claude Code 对话框里直接调用”成立。

## Automated Checks

- 3/3 PLAN 均有 SUMMARY 与原子提交。
- 关键文件存在，SUMMARY Self-Check 均为 PASSED。
- `bash -n scripts/install-demostory-skill.sh` 通过。
- 项目未配置独立 build/test runner；post-merge gate 按规则跳过 build 并执行空 test gate。
- Schema drift 未发现。
- Codebase drift 检查因沙箱 Node `EPERM` 跳过（非阻断）。

## Next Action

运行 `$gsd-plan-phase 1 --gaps`，根据本报告创建 gap-closure plans；修复后运行 `$gsd-execute-phase 1 --gaps-only` 并重新验证。
