---
phase: 01-terminal-skeleton
plan: 04
subsystem: security
tags: [node, filesystem, nofollow, symlink, yaml, claude-code-skill]

requires:
  - phase: 01-terminal-skeleton
    provides: DemoStory new/list/show skill 协议与仓库内 story.md 存储结构
provides:
  - 依赖为零的 no-follow story write/list/show helper
  - 仅允许 bundled helper 的 Claude Code command-scoped Bash 权限
  - 符号链接、路径逃逸、YAML 转义和输出上限回归测试
affects: [phase-01-installer, phase-01-uat, phase-02-generators, story-storage]

tech-stack:
  added: []
  patterns:
    - 所有 story I/O 经过同一个 Node helper，逐段 lstat、physical containment 与 O_NOFOLLOW 失败关闭
    - 模型内容只作为 JSON heredoc 数据输入，YAML 字符串由 JSON-compatible 双引号序列化

key-files:
  created:
    - .claude/skills/demostory/scripts/demostory-fs.mjs
    - tests/demostory-fs.test.mjs
  modified:
    - .claude/skills/demostory/SKILL.md
    - .claude/skills/demostory/references/list-show-spec.md
    - .planning/phases/01-terminal-skeleton/SKELETON.md

key-decisions:
  - "使用本机 Claude Code 2.1.207 帮助与 claude-plugins-official 本地文档确认 Bash(command:*) 权限语法"
  - "以 Bash(node ${CLAUDE_SKILL_DIR}/scripts/demostory-fs.mjs:*) 取代 Write 与通用 Bash，无法执行 no-follow 时失败关闭"
  - "skill 层把 slug 收窄到 Unicode 字母/数字/_/-，helper 层仍独立拒绝路径分隔符、遍历和控制字符"

patterns-established:
  - "Story storage boundary: nearest physical git root → no-follow component walk → exclusive temp file → rename"
  - "Security regression: 每个危险 symlink 场景都对仓库外 sentinel 的内容和 metadata 做不变性断言"

requirements-completed:
  - INPUT-01
  - INPUT-03
  - STORY-01
  - STORY-02
  - STORY-03
  - STORY-04
  - LIB-01

duration: 14 min
completed: 2026-07-13
---

# Phase 1 Plan 4: No-Follow Story Storage Boundary Summary

**DemoStory 的 new/list/show 已统一到一个 no-follow Node 存储边界，并以命令级 Claude 权限和 10 项安全回归证明不会通过符号链接读写仓库外文件。**

## Performance

- **Duration:** 14 min
- **Started:** 2026-07-13T10:12:32Z
- **Completed:** 2026-07-13T10:26:00Z
- **Tasks:** 3
- **Files modified:** 5

## Accomplishments

- 实现 `write/list/show` helper：验证精确 JSON schema、限制 source_files、原子写入、拒绝覆盖、50/200 输出上限和独立退出码。
- 将 skill 的故事 I/O 全部改为 bundled helper，移除 Write，并只授权 `Bash(node ${CLAUDE_SKILL_DIR}/scripts/demostory-fs.mjs:*)`。
- 用 10 项 Node 测试覆盖正常读写、重复写、路径输入、4 类 symlink、sentinel 不变性、YAML 特殊字符和输出上限。

## Task Commits

Each task was committed atomically:

1. **Task 1: Implement the bundled no-follow story filesystem helper** - `edeb18d` (feat)
2. **Task 2: Route the skill exclusively through the restricted helper** - `e804f20` (fix)
3. **Task 3: Add boundary and serialization regression tests** - `7d7232e` (test)

## Files Created/Modified

- `.claude/skills/demostory/scripts/demostory-fs.mjs` - physical repository discovery、no-follow story storage、JSON/YAML serialization 与 capped list/show。
- `tests/demostory-fs.test.mjs` - 临时仓库中的跨平台 Node 回归测试，不传递用户 HOME。
- `.claude/skills/demostory/SKILL.md` - 受限 helper 权限、JSON heredoc 写入和无备用 story I/O 工作流。
- `.claude/skills/demostory/references/list-show-spec.md` - helper JSON/退出码到用户消息的只读映射。
- `.planning/phases/01-terminal-skeleton/SKELETON.md` - 保留 D-01/D-02，并用窄 helper 例外 supersede 原 no-Bash 决策。

## Decisions Made

- 本机 Claude Code `2.1.207` 的 `--allowed-tools` 帮助给出 `Bash(git *)` 示例；本地官方 `claude-plugins-official` frontmatter reference 定义 `Bash(command:*)`，官方插件也使用带安装目录变量的脚本前缀，因此采用 helper 精确前缀规则，不使用 unrestricted Bash。
- 描述、模型输出、文件路径和正文仅进入单引号高熵 heredoc JSON；slug 在 skill 层先收窄字符集，再由 helper 独立验证。
- list 遇到 malformed story 时返回 warnings 并跳过；show 与 write 遇到 unsafe path 直接以独立非零退出码失败，不做降级读取。

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] 末端缺失时仍须检查现存父级 symlink**
- **Found during:** Task 3（symlinked `.demostory` regression）
- **Issue:** 非创建模式先检查完整 storage leaf 是否存在；当 `.demostory` 是 symlink 且外部没有 `projects` 时，会把 leaf 当成普通“不存在”并返回空列表。
- **Fix:** 在判断 leaf 是否存在前，用允许缺失尾部的 component walk 检查全部现存父组件；任何 symlink 立即以 unsafe-path 退出。
- **Files modified:** `.claude/skills/demostory/scripts/demostory-fs.mjs`
- **Verification:** `symlinked .demostory component fails closed without touching outside` 及完整 10/10 test suite 通过。
- **Committed in:** `7d7232e`

---

**Total deviations:** 1 auto-fixed（1 bug）。**Impact on plan:** 修复直接强化计划要求的物理存储边界，无范围扩张。

## Issues Encountered

- 默认文件沙箱禁止测试进程再启动 Node helper，表现为 `spawn /usr/bin/node EPERM`。获批后在沙箱外运行同一套无网络、仅写 `/tmp` 的测试，10/10 通过；这是测试环境限制，不是产品失败。
- 系统没有 Ruby，未用 Ruby 解析 frontmatter；权限语法改由已安装 Claude CLI 帮助与本机官方插件文档双重核验，skill 静态门禁通过。

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- GAP-01 和 WR-03 已由可执行边界与回归测试关闭，01-05 可继续修复安装器事务性和文档/fixture。
- 真实 Claude Code `/demostory new/list/show` UAT 仍属于 01-06；本计划未调用 Claude 服务，也未声称宿主 UAT 已通过。

## Verification

- PASS `node --check .claude/skills/demostory/scripts/demostory-fs.mjs`
- PASS `node --test tests/demostory-fs.test.mjs`：10 tests, 10 pass, 0 fail
- PASS frontmatter 仅含 Read/Grep/Glob 与一个 helper-scoped Bash rule；无 unrestricted Bash、Write、WebFetch
- PASS SKILL.md 无直接针对 story storage 的 Read/Glob/Write 指令，list/show 规范明确“不得回退”
- PASS SKELETON 保留 D-01/D-02 且记录旧 no-Bash 决策的 supersession

## Self-Check: PASSED

---
*Phase: 01-terminal-skeleton*
*Completed: 2026-07-13*
