---
phase: 01-terminal-skeleton
plan: 03
subsystem: distribution
tags: [claude-code-skill, bash, installer, documentation]

requires:
  - phase: 01-terminal-skeleton
    provides: 项目本地 DemoStory skill、new/list/show 工作流与本地 story.md 样例
provides:
  - 安全、幂等的 DemoStory 全局安装器
  - 中文安装、命令、frontmatter、限制与排错文档
  - Phase 1 七项成功标准的本地机械验证记录
affects: [phase-02-generators, phase-03-library-versioning, user-onboarding]

tech-stack:
  added: []
  patterns:
    - 安装测试使用隔离的临时 HOME，不触碰用户真实 ~/.claude
    - 全局覆盖前默认拒绝，并拒绝符号链接源目录

key-files:
  created:
    - scripts/install-demostory-skill.sh
    - README.md
  modified: []

key-decisions:
  - "全局安装目标固定为 $HOME/.claude/skills/demostory，不接受外部目标路径"
  - "Claude 服务不可用期间不调用 Claude CLI；Phase 1 仅声明本地可验证项通过，真实宿主 UAT 仍待补"

patterns-established:
  - "可重复安装：目标存在时询问 Target exists. Overwrite? [y/N]，空输入安全取消"
  - "发布文档与 skill 规范同步，明确 5+2 扫描上限与只读命令边界"

requirements-completed:
  - LIB-01
  - INPUT-03

duration: 3 min
completed: 2026-07-13
---

# Phase 1 Plan 3: Global Installer and README Summary

**DemoStory 已具备不覆盖用户真实配置的幂等全局安装器，以及覆盖安装、new/list/show、frontmatter 和已知限制的中文使用文档。**

## Performance

- **Duration:** 3 min
- **Started:** 2026-07-13T09:30:31Z
- **Completed:** 2026-07-13T09:33:15Z
- **Tasks:** 3
- **Files modified:** 2

## Accomplishments

- 实现无外部依赖的 Bash 安装器，支持初次安装、默认不覆盖和确认覆盖三条路径。
- 为新用户提供 78 行中文 README，包含双安装方式、命令参考、YAML schema、路线图和故障排查。
- 通过隔离的 `/tmp` HOME 和现有 story.md 样例，机械验证 Phase 1 七项 ROADMAP 标准与安全门。

## Task Commits

Each task was committed atomically:

1. **Task 1: Write install-demostory-skill.sh installer** - `5cd6929` (feat)
2. **Task 2: Write README.md** - `b0136bc` (docs)
3. **Task 3: Final Phase 1 verification** - `91edc12` (test, verification-only empty commit)

## Files Created/Modified

- `scripts/install-demostory-skill.sh` - 检查源目录、拒绝符号链接、确认覆盖并安装到用户 skill 目录。
- `README.md` - DemoStory 的中文安装与使用手册。

## Decisions Made

- 不向安装器开放目标路径参数，从接口层面把写入范围固定为 `$HOME/.claude/skills/demostory`。
- 安装和重装验证全部运行在 `mktemp` 创建的假 HOME 中，不读写用户真实 `~/.claude`。
- 当前 Claude 外部服务不可用，本计划禁止调用或等待 Claude CLI，也不把真实 Claude 会话标记为已通过。

## Deviations from Plan

None - plan artifacts and local mechanical verification were completed as specified.

## Issues Encountered

- Claude 外部服务当前不可用。按用户指示，本计划未调用 Claude CLI，仅验证文件协议、安装行为、现有生成样例和安全约束。真实 `/demostory new/list/show` 宿主会话 UAT 尚未完成。

## User Setup Required

None - no external service configuration is required. 需要全局使用时，用户可在 Claude 服务恢复后手动运行 `bash scripts/install-demostory-skill.sh`。

## Next Phase Readiness

- Phase 1 的本地实现、分发产物和可机械验证项已完成，可进入 Phase 2 知识库与四类输出开发。
- 真实 Claude Code 宿主 UAT 仍是待办；这是外部服务可用性限制，不是已完成的验证。

## Verification

- PASS SC1：项目本地 `SKILL.md` 存在；安装器在 `/tmp/demostory-phase1-final.*` 隔离 HOME 中生成全局目录，第二次运行出现覆盖提示。
- PASS SC2：扫描规则包含 Glob/Grep、指定白名单、噪声目录排除、技术关键词及 5+2 上限。
- PASS SC3：现有 story.md 样例包含四个 frontmatter 键和“一句话定位 / 故事弧 / 情感钩子”三段正文。
- PASS SC4：输入过简协议和现有样例均包含 `## ⚠ 信息不足提示`。
- PASS SC5：`list` 分支与 reference 覆盖 frontmatter 摘要、降序和 Markdown 表格。
- PASS SC6：`show` 分支与 reference 覆盖 slug 清理、固定路径、原样显示和 200 行上限；`../../etc/passwd` 演练只得到安全 slug `etcpasswd`。
- PASS SC7：README 包含安装、命令、frontmatter schema、已知限制和路线图，总计 78 行。
- PASS 安全门：frontmatter 精确声明 `allowed-tools: Read Grep Glob Write`，未授权 Bash 或 WebFetch；slug 必须清理后再进入固定项目路径。
- LIMITATION：未调用 Claude CLI，未完成真实 Claude Code 端到端会话 UAT。

## Self-Check: PASSED

---
*Phase: 01-terminal-skeleton*
*Completed: 2026-07-13*
