---
phase: 01-terminal-skeleton
plan: 05
subsystem: installer
tags: [bash, transactional-install, rollback, failure-injection, documentation]

requires:
  - phase: 01-terminal-skeleton
    provides: no-follow DemoStory filesystem helper and complete skill artifact set from Plan 01-04
provides:
  - staged and rollback-safe global DemoStory installer
  - isolated failure-injection regression suite using fake HOME directories
  - accurate local installation, scan troubleshooting, helper permission, and fixture provenance documentation
affects: [phase-01-uat, global-installation, skill-distribution, documentation]

tech-stack:
  added: []
  patterns:
    - same-filesystem stage and validate before backup and atomic replacement
    - PATH-shim failure injection against temporary source copies and fake HOME

key-files:
  created:
    - tests/install-demostory-skill.test.sh
    - tests/fixtures/story-offline.md
  modified:
    - scripts/install-demostory-skill.sh
    - README.md
    - .claude/skills/demostory/SKILL.md

key-decisions:
  - "Validate SKILL.md, both references, and the bundled filesystem helper before and after replacement"
  - "Use PATH shims for production-realistic failure injection instead of adding installer-only test flags"
  - "Treat the offline story fixture as schema evidence only, never as Claude host identity or end-to-end UAT evidence"

patterns-established:
  - "Transactional skill install: stage -> validate -> backup -> rename -> validate -> cleanup"
  - "Installer regressions preserve sentinel content and checksum and assert zero staging/backup leaks"

requirements-completed:
  - INPUT-03
  - LIB-01

duration: 15 min
completed: 2026-07-13
---

# Phase 1 Plan 5: Transactional Installer and Evidence Hygiene Summary

**DemoStory 全局安装现已具备同文件系统暂存、完整校验、原子替换和失败回滚，并由 8 个隔离用例证明旧安装不会因覆盖失败而受损。**

## Performance

- **Duration:** 15 min
- **Started:** 2026-07-13T10:25:00Z
- **Completed:** 2026-07-13T10:40:22Z
- **Tasks:** 3
- **Files modified:** 5

## Accomplishments

- 将覆盖安装改为“暂存完整副本 → 校验四个必需产物 → 备份旧版本 → 原子替换 → 最终校验”，失败 trap 自动恢复原安装。
- 新增 8 个命名安装器用例，以临时源码副本和 fake HOME 覆盖首装、拒绝、覆盖、symlink 及三类故障注入；所有失败路径都验证 sentinel 内容和 `cksum` 不变且无临时目录泄漏。
- 修正项目本地安装命令、实际扫描排错、bundled helper 权限说明，并新增明确标记为非 Claude、非 UAT 的离线 schema fixture。

## Task Commits

Each task was committed atomically:

1. **Task 1: Make overwrite installation staged and rollback-safe** - `64f0d4a` (fix)
2. **Task 2: Add isolated installer failure-injection tests** - `e66b805` (test)
3. **Task 3: Correct installation docs, scan troubleshooting, and fixture provenance** - `8e4f1a3` (docs)

## Files Created/Modified

- `scripts/install-demostory-skill.sh` - Bash 3.2-compatible staged installer with backup restoration and symlink rejection.
- `tests/install-demostory-skill.test.sh` - Eight portable cases using temporary source copies, fake HOME, checksums, leak checks, and PATH shims.
- `README.md` - Explicit source/target installation commands, transactional overwrite behavior, actual scan exclusions, and helper requirements.
- `tests/fixtures/story-offline.md` - Schema-only offline fixture with `model_version: "offline-fixture"` and explicit non-UAT provenance.
- `.claude/skills/demostory/SKILL.md` - Repo-too-large warning aligned with the fixed exclude-list implementation.

## Decisions Made

- 旧安装在 staged copy 通过四文件校验前完全不移动；替换开始后只通过同文件系统 rename 管理备份和回滚。
- 故障测试不向生产安装器加入隐藏开关，而是通过临时 `PATH` shim 让 `cp` 或指定次序的 `mv` 真实失败。
- README 和 fixture 都明确区分离线 schema 证据与真实 Claude Code 宿主 UAT，避免把其他运行时产物误当作模型身份验证。

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] 同步修正 skill 内残留的 `.gitignore` 错误警告**
- **Found during:** Task 3（扫描排错文档校准）
- **Issue:** README 已改为真实的固定排除规则，但 `SKILL.md` 的 repo-too-large 固定消息仍建议修改不会被读取的 `.gitignore`，会继续误导实际用户。
- **Fix:** 把 skill 固定警告同步改为缩小仓库或调整已安装的 `repo-scan-rules.md` 排除目录，并明确不读取 `.gitignore`。
- **Files modified:** `.claude/skills/demostory/SKILL.md`
- **Verification:** README 与 SKILL 的 repo-too-large 指引均指向实际排除规则；相关 grep 门禁通过。
- **Committed in:** `8e4f1a3`

---

**Total deviations:** 1 auto-fixed（1 bug）。**Impact on plan:** 修复消除了同一功能在运行指令与 README 间的直接矛盾，无范围扩张。

## Issues Encountered

- 默认文件沙箱下 `node --test` 无法启动 helper 子进程，只返回不透明的 suite failure；在获批的沙箱外以同一命令重跑后 10/10 通过，确认是子进程权限环境限制而非产品回归。

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- GAP-02、WR-01、WR-02 和 WR-04 已关闭；安装器及文档可进入真实宿主验收。
- 01-06 仍需在 Claude 服务可用后执行真实 `/demostory new/list/show` UAT；本计划未调用 Claude 服务，也未声称该 UAT 已通过。

## Verification

- PASS `bash -n scripts/install-demostory-skill.sh`
- PASS `bash tests/install-demostory-skill.test.sh`：8 named cases, 8 pass, 0 fail
- PASS source/line-order checks：copy 和 staged validation 均发生在旧 DEST rename 之前，且安装器不存在 `rm -rf "$DEST"`
- PASS README target-path、scan-rules、bundled-helper 和 helper-scoped permission assertions
- PASS `tests/fixtures/story-offline.md` provenance assertions；Git 未跟踪任何 `.demostory/` fixture
- PASS `node --test tests/demostory-fs.test.mjs`（沙箱外仅写临时目录）：10 tests, 10 pass, 0 fail

## Self-Check: PASSED

---
*Phase: 01-terminal-skeleton*
*Completed: 2026-07-13*
