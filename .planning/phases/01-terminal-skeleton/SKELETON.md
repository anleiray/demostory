---
phase: 01-terminal-skeleton
type: skeleton
created: 2026-07-13
---

# Phase 1 — Walking Skeleton Decisions

This file records the architectural decisions made during the Walking Skeleton
phase. Downstream phases build on these without renegotiating.

## Architecture: Claude Code Skill (NOT standalone CLI)

**Decision (per D-01 / D-02):** DemoStory ships as a **Claude Code skill**, not
a standalone Python CLI. The skill reuses the host's REPL, rendering, and
model (default Opus 4.8 / Sonnet 4.5). No click, no prompt_toolkit, no rich,
no independent LLM SDK, no pydantic.

**Why:** Zero extra package dependencies, zero extra model/API setup, zero extra
token cost (host model already paid for). Read/Grep/Glob scan the current repo;
a bundled dependency-free Node helper owns security-sensitive story storage.

**Stack eliminated vs original research:**
- DeepSeek V4-Pro / Claude Sonnet 4.5 API → use host model
- anthropic SDK → not needed
- click / prompt_toolkit → not needed
- rich → not needed
- jinja2 → not needed (Claude reads Markdown reference directly)
- python-frontmatter → not needed (bundled Node helper serializes YAML)
- pydantic → not needed (Claude self-validates)

## Skill Layout

```
~/.claude/skills/demostory/        # global install (D-03)
├── SKILL.md                        # entry point — frontmatter + dispatch logic
├── references/                     # reference files loaded by Claude when needed
└── scripts/demostory-fs.mjs        # no-follow story storage boundary

# project-local override (optional, same layout)
.claude/skills/demostory/
```

The `SKILL.md` body is the orchestrator: it parses the user's first argument
(`new` / `list` / `show`) and dispatches to inline instructions. D-01/D-02
remain unchanged: Claude Code is the host and no independent LLM API or Python
package is introduced.

## Required Frontmatter (per Claude Code skill spec)

```yaml
---
name: demostory
description: ...
allowed-tools:
  - Read
  - Grep
  - Glob
  - "Bash(node ${CLAUDE_SKILL_DIR}/scripts/demostory-fs.mjs:*)"
---
```

**Superseded security decision (2026-07-13):** The earlier “Markdown all the
way down / no Bash” decision is false for filesystem isolation: prompt-only
Read/Write paths can follow symlinks. It is replaced by one narrow exception.
The skill may invoke only the bundled helper through the command-scoped rule
`Bash(node ${CLAUDE_SKILL_DIR}/scripts/demostory-fs.mjs:*)`. General Bash,
Write, and WebFetch remain unavailable. If Claude Code cannot enforce that
rule, execution fails closed; permissions must never be broadened.

## Output Layout

```
<repo-root>/.demostory/
├── projects/
│   └── <slug>/                  # one folder per demo
│       └── story.md             # YAML frontmatter + 3 Markdown sections
└── .gitignore-style             # recommended to gitignore in v1
```

`.demostory/` is a sibling of `.git/`, `.planning/`, etc. It is NOT inside
`.claude/skills/`.

## Repo Scan Strategy (locked)

- **Whitelist extensions** (D-10): `.py`, `.cpp`, `.h`, `.hpp`, `.md`, `.yaml`,
  `.toml`, `package.json`, `CMakeLists.txt`
- **Exclude dirs** (D-09): `.git/`, `node_modules/`, `__pycache__/`, `.venv/`,
  `.planning/`, `.demostory/` itself
- **Grep keywords** (D-11): `ROS`, `机械臂`, `抓取`, `力控`, `双机械臂`,
  `灵巧手`, `感知`
- **Context cap** (D-12): max 5 source files + 2 config files as prompt context

## Frontmatter Schema (per D-08)

```yaml
---
demo_name: <string>
created_at: <ISO-8601>
model_version: <string>      # e.g. "claude-opus-4-8"
source_files:                # list of {path, hits, reason}
  - path: src/grasp.py
    hits: 7
    reason: "ROS, 抓取, 力控"
---
```

## Markdown Body Structure

1. `## 一句话定位` (STORY-01)
2. `## 故事弧` (STORY-02)
3. `## 情感钩子` (STORY-03)
4. If input was too thin (D-13): `## ⚠ 信息不足提示` listing Claude's assumptions

## Slug Rules (Claude's Discretion)

Format: `<first-20-chars-of-description>-<unix-timestamp>`. Sanitize by
stripping path-traversal chars (`../`, `/`, `\`, NUL). If description contains
non-ASCII Chinese, keep them in the slug.

## Walking Skeleton Deliverable (this phase)

The thinnest end-to-end working slice:

`/demostory new <demo 描述>` →
1. Skill activates (Claude reads SKILL.md)
2. Glob + Grep scans repo per locked rules
3. Claude composes story using repo context + host model
4. Sends JSON to the bundled helper, which writes the story with no-follow checks
5. Echoes "✓ 生成完成" + first 5 lines of story in conversation

**Out of skeleton scope (later plans):**
- `/demostory list` and `/demostory show <slug>` (Plan 02)
- README + installation guide (Plan 02)
- Dual-installation script (global + project) (Plan 02)
- `.demostory/` .gitignore decision (Plan 02)

## Threat Model Highlights (Phase 1)

| Threat | Mitigation |
|--------|-----------|
| Path traversal or symlink escape | Strict slug alphabet + component `lstat` + physical containment + `O_NOFOLLOW` |
| Frontmatter injection (`---` or hostile file name) | Helper emits every string with JSON-compatible YAML double quotes |
| Over-broad tool access | One command-scoped helper rule; no general Bash, Write, or WebFetch |
| Info disclosure (file contents echoed) | Cap context at 5 source + 2 config files |
| Glob/Grep DoS | Hard cap on file count + exclude noisy dirs |

## Phase Exit Criteria

Phase 1 done when:
- [x] `SKILL.md` written, frontmatter locked, dispatched commands documented
- [x] `/demostory new <描述>` produces `story.md` end-to-end
- [x] Frontmatter contains `demo_name`, `created_at`, `model_version`, `source_files`
- [x] Repo scan obeys D-09/D-10/D-11/D-12 caps
- [x] `allowed-tools` restricted to repository scan tools + one bundled helper command
- [x] Slug sanitizer prevents path traversal
