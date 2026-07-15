---
phase: 01-terminal-skeleton
verified: 2026-07-15T12:00:00Z
status: passed
score: 14/14
re_verification:
  previous_status: gaps_found
  previous_score: 10/14
  gaps_closed:
    - "GAP-01: File system boundary can be bypassed by symlinks"
    - "GAP-02: Failed overwrite installation destroys old version"
    - "GAP-03: Documentation and serialization protocol inconsistencies"
    - "GAP-04: Real Claude Code main chain not verified"
  gaps_remaining: []
  regressions: []
---

# Phase 1: Terminal Skeleton Verification Report (Re-verification)

**Phase Goal:** Ship the Walking Skeleton — a minimal DemoStory skill that works end-to-end in a real Claude Code session.

**Verified:** 2026-07-15T12:00:00Z

**Status:** passed

**Re-verification:** Yes — after gap closure plans 01-04, 01-05, 01-06

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Skill is installable globally and project-locally | ✓ VERIFIED | scripts/install-demostory-skill.sh exists, tested with 8 cases (all pass), README documents both installation methods |
| 2 | `/demostory new` triggers in Claude Code and scans repository | ✓ VERIFIED | SKILL.md command parsing, repo-scan-rules.md defines whitelist/exclusions, HUMAN-UAT test 1 confirms real scan with 3 files |
| 3 | Skill uses Read/Grep/Glob for scanning, not arbitrary Bash | ✓ VERIFIED | SKILL.md allowed-tools: Read, Grep, Glob, command-scoped helper only; HUMAN-UAT test 6 confirms tool log |
| 4 | Story output has 4-key frontmatter + 3 sections in Chinese | ✓ VERIFIED | SKILL.md workflow generates demo_name/created_at/model_version/source_files + 一句话定位/故事弧/情感钩子; real story.md confirms structure |
| 5 | Information-insufficient warning appears when input is minimal | ✓ VERIFIED | SKILL.md step 2.4 defines < 15 chars triggers warning; real story shows `## ⚠ 信息不足提示` section |
| 6 | Stories persist to `.demostory/projects/<slug>/story.md` | ✓ VERIFIED | SKILL.md workflow writes through helper; real file exists at `.demostory/projects/双机械臂协同叠衣服-1784073600/story.md` |
| 7 | `/demostory list` shows all projects with frontmatter summary | ✓ VERIFIED | SKILL.md list command, list-show-spec.md defines format; HUMAN-UAT test 2 confirms list rendered correctly |
| 8 | `/demostory show <slug>` displays complete story.md | ✓ VERIFIED | SKILL.md show command; HUMAN-UAT test 3 confirms original story displayed with no Write calls |
| 9 | Path traversal attempts are rejected | ✓ VERIFIED | SKILL.md slug validation (Unicode letters/digits/_/-only); HUMAN-UAT test 4 confirms `../../etc/passwd` rejected as invalid slug |
| 10 | Symlink escape attempts are rejected | ✓ VERIFIED | Helper uses O_NOFOLLOW and lstat checks; HUMAN-UAT tests 5 confirms leak-story and leak-dir rejected with exit code 3 |
| 11 | Story I/O uses only bundled helper, not direct Write | ✓ VERIFIED | SKILL.md allowed-tools has no Write, only helper-scoped Bash; HUMAN-UAT test 6 confirms no direct Write in tool log |
| 12 | Installer is transactional and rollback-safe | ✓ VERIFIED | install-demostory-skill.sh uses mktemp staging, no `rm -rf $DEST`; 8/8 test cases pass including failure injection |
| 13 | README installation instructions are copy-pasteable | ✓ VERIFIED | README has explicit `/path/to/target-repo` placeholder, two-command local install; no self-copy issue |
| 14 | Real Claude Code session loads skill and executes commands | ✓ VERIFIED | HUMAN-UAT.md status: complete, 6/6 tests passed, model_version: claude-opus-4-8, real session evidence |

**Score:** 14/14 truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `.claude/skills/demostory/SKILL.md` | Skill entry point with command-scoped helper permission | ✓ VERIFIED | Exists, frontmatter valid, allowed-tools includes `Bash(node ${CLAUDE_SKILL_DIR}/scripts/demostory-fs.mjs:*)` |
| `.claude/skills/demostory/references/repo-scan-rules.md` | Whitelist, exclusions, keywords, top-N limits | ✓ VERIFIED | Exists, defines `.py/.cpp/.h/.hpp/.md/.yaml/.toml` whitelist, excludes `.git/node_modules/__pycache__/.venv/.planning/` |
| `.claude/skills/demostory/references/list-show-spec.md` | List/show output format and helper workflow | ✓ VERIFIED | Exists, defines JSON→Markdown format, 50/200 caps, no-fallback rule |
| `.claude/skills/demostory/scripts/demostory-fs.mjs` | No-follow story storage helper | ✓ VERIFIED | Exists, `node --check` passes, contains O_NOFOLLOW, lstat, realpath, write/list/show subcommands |
| `scripts/install-demostory-skill.sh` | Staged and rollback-safe global installer | ✓ VERIFIED | Exists, `bash -n` passes, contains mktemp, validates 4 artifacts before replacement |
| `tests/demostory-fs.test.mjs` | Filesystem boundary and YAML regression tests | ✓ VERIFIED | Exists, 10/10 tests pass, includes symlink/traversal/YAML-escaping cases |
| `tests/install-demostory-skill.test.sh` | Installer failure-injection tests | ✓ VERIFIED | Exists, 8/8 named cases pass, covers initial/decline/overwrite/symlink/failures |
| `tests/fixtures/story-offline.md` | Schema-only fixture with provenance label | ✓ VERIFIED | Exists, uses `model_version: "offline-fixture"`, explicit non-UAT disclaimer |
| `README.md` | Installation, commands, schema, limitations | ✓ VERIFIED | Exists, documents global/local install, 3 commands, frontmatter schema, helper requirement |
| `.planning/phases/01-terminal-skeleton/01-HUMAN-UAT.md` | Real-host UAT evidence | ✓ VERIFIED | Exists, status: complete, 6/6 tests passed, includes Claude session metadata |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|----|--------|---------|
| SKILL.md | demostory-fs.mjs | command-scoped Bash invocation | ✓ WIRED | Frontmatter declares `Bash(node ${CLAUDE_SKILL_DIR}/scripts/demostory-fs.mjs:*)`, commands reference helper in new/list/show workflows |
| demostory-fs.mjs | story.md | no-follow write/list/show with lstat and O_NOFOLLOW | ✓ WIRED | Helper implements physical-root resolution, component lstat, O_NOFOLLOW open; 10/10 tests verify boundary |
| README | install-demostory-skill.sh | global installation command | ✓ WIRED | README documents `bash scripts/install-demostory-skill.sh` |
| install-demostory-skill.sh | demostory-fs.mjs | staged validation before replacement | ✓ WIRED | Installer validates `scripts/demostory-fs.mjs` exists and is regular file before installing |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|-------------------|--------|
| `.demostory/projects/双机械臂协同叠衣服-1784073600/story.md` | frontmatter + body | SKILL.md workflow → helper write → atomic file creation | Yes (real Claude-generated Chinese narrative) | ✓ FLOWING |
| HUMAN-UAT.md test results | observed outputs | Real Claude Code session commands | Yes (actual tool log, generated slug, sentinel checksums) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Helper syntax is valid | `node --check .claude/skills/demostory/scripts/demostory-fs.mjs` | No errors | ✓ PASS |
| Helper tests pass | `node --test tests/demostory-fs.test.mjs` | 10/10 tests pass | ✓ PASS |
| Installer tests pass | `bash tests/install-demostory-skill.test.sh` | 8/8 cases pass | ✓ PASS |
| Installer syntax valid | `bash -n scripts/install-demostory-skill.sh` | No errors | ✓ PASS |

### Probe Execution

No probes defined for this phase. Verification relies on unit tests and real-host UAT.

### Requirements Coverage

| Requirement | Description | Status | Evidence |
|-------------|-------------|--------|----------|
| INPUT-01 | User can input demo description via terminal dialog | ✓ SATISFIED | `/demostory new <描述>` accepts free text; HUMAN-UAT test 1 demonstrates real input |
| INPUT-03 | System can reuse/iterate on historical projects | ✓ SATISFIED | `/demostory list` and `/demostory show` enable browsing history; HUMAN-UAT tests 2-3 confirm |
| STORY-01 | System outputs "one-sentence positioning" | ✓ SATISFIED | SKILL.md defines `## 一句话定位` section; real story.md contains it |
| STORY-02 | System outputs story arc | ✓ SATISFIED | SKILL.md defines `## 故事弧` section; real story.md contains 4 paragraphs |
| STORY-03 | System outputs emotional hooks | ✓ SATISFIED | SKILL.md defines `## 情感钩子` section; real story.md contains 4 concrete hooks |
| STORY-04 | Narrative supports natural Chinese and avoids buzzwords | ✓ SATISFIED | SKILL.md writing constraints forbid套话 (buzzwords), require concrete details; real story demonstrates colloquial style |
| LIB-01 | Generated documents auto-save as local Markdown + frontmatter | ✓ SATISFIED | Helper writes to `.demostory/projects/<slug>/story.md` with 4-key YAML frontmatter |

### Anti-Patterns Found

No blockers or warnings identified in gap-closure commits. Previous issues resolved:

- **Previous GAP-01 (symlink bypass):** Closed by helper's O_NOFOLLOW and lstat checks; 4 symlink test cases pass
- **Previous GAP-02 (installer destroys old version):** Closed by staged validation and atomic rename; 3 failure-injection cases confirm rollback
- **Previous GAP-03 (doc inconsistencies):** Closed by README corrections, YAML serialization, fixture provenance labeling
- **Previous GAP-04 (no real-host UAT):** Closed by HUMAN-UAT.md with 6/6 tests passed in real Claude Code session

### Human Verification Required

None. All verifiable claims have been proven through:
1. Automated tests (10/10 helper tests, 8/8 installer tests)
2. Real Claude Code UAT (6/6 tests passed, recorded in HUMAN-UAT.md)
3. Codebase artifact verification (all must-have files exist and are wired)

---

## Re-Verification Summary

**Previous status (2026-07-13):** gaps_found — 10/14 truths verified, 4 gaps blocking goal achievement

**Gap closure work:**
- **Plan 01-04:** Implemented no-follow helper, command-scoped Bash permission, 10 regression tests
- **Plan 01-05:** Made installer transactional with staging and rollback, added 8 failure-injection tests, corrected README and fixture provenance
- **Plan 01-06:** Completed real Claude Code UAT with 6/6 tests passed

**Current status (2026-07-15):** passed — 14/14 truths verified, 0 gaps remaining

**Regressions:** None. All previously passing truths remain verified. Gap-closure work strengthened the original design without breaking existing functionality.

**Goal achievement:** The Walking Skeleton is now proven end-to-end. Real Claude Code session evidence (HUMAN-UAT.md) confirms:
- Skill loads with command-scoped helper permission
- `/demostory new` scans real repository and generates valid story through bundled helper
- `/demostory list` and `/demostory show` render created project without Write calls or path leakage
- Unsafe slug (`../../etc/passwd`) and symlink fixtures (leak-story, leak-dir) are rejected
- Tool log shows only repository scan tools (Read/Grep/Glob) plus bundled helper, no arbitrary Bash or WebFetch
- Outside sentinel remained unchanged (SHA256 verified before and after)

Phase 1 goal "Ship the Walking Skeleton — a minimal DemoStory skill that works end-to-end in a real Claude Code session" is achieved.

---

_Verified: 2026-07-15T12:00:00Z_
_Verifier: Claude (gsd-verifier)_
