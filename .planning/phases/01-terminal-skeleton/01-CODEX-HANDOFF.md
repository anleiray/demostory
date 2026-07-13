# Phase 1 Codex → Claude Code Handoff

**Date:** 2026-07-13  
**Status:** Original Phase 1 plans executed; verification is `gaps_found`; gap plans are planned but not executed.

## What Codex completed

- Executed and committed original Plans 01-01, 01-02, and 01-03.
- Produced the DemoStory skill, scan/list/show references, README, and installer.
- Ran local static, YAML, file-level, and isolated installer checks without
  claiming a real Claude host pass.
- Wrote and committed `01-REVIEW.md` (`issues_found`, 2 Critical + 4 Warning)
  and `01-VERIFICATION.md` (`gaps_found`, score 10/14).
- Set `.planning/config.json` to `runtime: codex` and
  `workflow.use_worktrees: false`, because Codex cannot provide GSD's assumed
  worktree isolation.

## Why Phase 1 is not complete

1. Direct Read/Write story paths can follow symlinks outside the repository.
2. The installer deletes the old install before the new copy is known-good.
3. README, YAML path escaping, and offline fixture provenance need correction.
4. Real `/demostory new/list/show` UAT was impossible because Claude service
   was unavailable.

## Gap plans left for execution

- `01-04-PLAN.md` — bundled Node no-follow storage helper, restricted helper
  permission, YAML-safe serialization, and security regressions.
- `01-05-PLAN.md` — staged/rollback-safe installer, failure-injection tests,
  README and fixture corrections.
- `01-06-PLAN.md` — real Claude Code human UAT; must remain pending while the
  service is unavailable.

All three have `gap_closure: true` and are intended for:

`$gsd-execute-phase 1 --gaps-only`

## Claude-specific unresolved point

Codex could not verify the current official syntax for a command-scoped skill
permission that allows only:

`node ${CLAUDE_SKILL_DIR}/scripts/demostory-fs.mjs ...`

Before broadening `allowed-tools`, validate the exact syntax using the installed
Claude Code parser or current official docs. If command-scoped Bash cannot be
enforced, stop and redesign. Do not fall back to unrestricted Bash, and do not
describe prompt-only path cleaning as symlink-safe.

## Evidence and safety rules

- Never point a symlink UAT at real secrets; use a disposable outside sentinel.
- Do not treat `tests/fixtures/story-offline.md` as evidence of Claude model
  identity or host integration.
- Do not delete the untracked `.claude/worktrees/` directory automatically. It
  came from an earlier interrupted Claude/GSD attempt and was preserved for
  manual inspection.
- Re-run code review and phase verification after gap execution.

## Relevant Codex-run commits

- `bbf7488` — Phase 1 code review report.
- `3dba37f` — verification gaps and corrected STATE.
- `ec72fdf` — safe Codex execution configuration.

Use `git log --oneline --grep='01-0[1-3]'` for implementation commits.

