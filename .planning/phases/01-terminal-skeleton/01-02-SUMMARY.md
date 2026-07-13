---
phase: 01-terminal-skeleton
plan: 02
subsystem: skill
tags: [claude-code-skill, markdown, project-library, path-safety]

requires:
  - phase: 01-terminal-skeleton
    provides: DemoStory skill 命令分发与可解析的 story.md 样例
provides:
  - 项目历史的 frontmatter 摘要表格规范
  - 安全、只读的 story.md 原文查看规范
  - list/show 命令到按需 reference 的真实分发工作流
affects: [01-03-installer-readme, phase-03-library-versioning]

tech-stack:
  added: []
  patterns:
    - 只读命令先加载权威 reference，再限制在 .demostory/projects/ 内读取
    - 用户 slug 先清理路径穿越字符，再拼接固定前缀

key-files:
  created:
    - .claude/skills/demostory/references/list-show-spec.md
  modified:
    - .claude/skills/demostory/SKILL.md

key-decisions:
  - "list/show 保持纯只读：分支和 reference 都明确禁止 Write"
  - "Claude 外部服务不可用时仅以本地静态检查和文件级演练验证，不把真实宿主会话标记为已通过"

patterns-established:
  - "历史列表：读取每个 story.md 前 15 行，按 created_at 降序，最多展示 50 行"
  - "原文查看：固定项目路径、清理 slug、最多展示 200 行且不改写内容"

requirements-completed:
  - LIB-01
  - INPUT-03

duration: 2 min
completed: 2026-07-13
---

# Phase 1 Plan 2: list / show Read-only Workflows Summary

**DemoStory 已具备按创建时间汇总项目 frontmatter 的 list 规范，以及限制路径、原样展示 story.md 的安全只读 show 工作流。**

## Performance

- **Duration:** 2 min
- **Started:** 2026-07-13T09:23:49Z
- **Completed:** 2026-07-13T09:25:59Z
- **Tasks:** 3
- **Files modified:** 2

## Accomplishments

- 建立 list 的确定性输出：空库提示、frontmatter 摘要、创建时间降序、Markdown 表格及 50 行上限。
- 建立 show 的安全读取协议：slug 清理、固定目录边界、缺失提示、原文展示及 200 行上限。
- 将 Plan 01 的 list/show 占位分支替换为按需读取 reference 的真实只读工作流，并保留 `new` 和工具权限锁。

## Task Commits

Each task was committed atomically:

1. **Task 1: Write list-show-spec reference** - `73afc98` (feat)
2. **Task 2: Update SKILL.md list/show branches** - `7e97bc8` (feat)
3. **Task 3: Smoke test list and show workflows locally** - `b720eb7` (test, verification-only empty commit)

## Files Created/Modified

- `.claude/skills/demostory/references/list-show-spec.md` - list/show 的输出格式、上限、缺失处理和只读安全边界。
- `.claude/skills/demostory/SKILL.md` - list/show 的真实命令分发与 reference 加载步骤。

## Decisions Made

- list 和 show 在两层指令中都明确禁止 Write，避免只读语义依赖单一提示位置。
- 对 `../../etc/passwd` 先移除路径穿越字符，得到安全的仓库内候选 slug；找不到时只返回项目缺失提示，不读取外部路径。

## Deviations from Plan

None - implementation followed the planned artifacts and behavior. The unavailable external Claude host changed only the verification method and is documented below.

## Issues Encountered

- 当前 Claude 外部服务不可用，因此没有调用或等待 Claude CLI，也没有声称完成真实 `/demostory list` / `show` 宿主会话。替代验证为不依赖外部服务的文件级演练：从 Plan 01 样例提取 frontmatter 并渲染表格、检查完整 story 的三段正文与 200 行上限、验证路径穿越输入只能落到安全的缺失项目响应，并确认演练过程没有修改 `.demostory/`。

## User Setup Required

None - no external service configuration required. Claude 服务恢复后需在真实 Claude Code 会话中补做 list/show UAT。

## Next Phase Readiness

- Plan 01-03 可基于完整的 new/list/show 命令集编写安装脚本和 README。
- 真实 Claude 宿主交互仍是 Phase 1 结束前的 UAT 项；本地可验证的实现与安全约束均已通过。

## Verification

- PASS：list-show-spec 包含 Glob + frontmatter Read + Markdown 表格、created_at 降序和 50 行上限。
- PASS：show 规范包含 slug 清理、固定 `.demostory/projects/` 前缀、缺失响应、原样展示和 200 行上限。
- PASS：SKILL.md 的 list/show 两个分支均读取 list-show-spec，`allowed-tools: Read Grep Glob Write` 与完整 `new` 工作流保持不变。
- PASS：本地样例被渲染为包含 slug、demo_name、created_at、model_version、文件数的表格行；33 行 story.md 的 frontmatter 与三段正文均可完整读取。
- PASS：`../../etc/passwd` 被清理为安全 slug `etcpasswd`，只产生仓库内项目缺失响应，未泄露外部文件内容。
- LIMITATION：真实 Claude Code `/demostory` 会话未执行；等待 Claude 服务恢复后补做 UAT。

## Self-Check: PASSED

---
*Phase: 01-terminal-skeleton*
*Completed: 2026-07-13*
