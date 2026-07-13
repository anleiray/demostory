---
phase: 01-terminal-skeleton
reviewed: 2026-07-13T10:15:00Z
depth: standard
files_reviewed: 7
files_reviewed_list:
  - .claude/skills/demostory/SKILL.md
  - .claude/skills/demostory/references/list-show-spec.md
  - .claude/skills/demostory/references/repo-scan-rules.md
  - .demostory/projects/做了一个双机械臂协同叠衣服的-demo-1783933907/story.md
  - .gitignore
  - README.md
  - scripts/install-demostory-skill.sh
findings:
  critical: 2
  warning: 4
  info: 0
  total: 6
status: issues_found
---

# Phase 1: Code Review Report

**Reviewed:** 2026-07-13T10:15:00Z
**Depth:** standard
**Files Reviewed:** 7
**Status:** issues_found

## Summary

本次审查覆盖 DemoStory skill 协议、list/show 规范、扫描规则、生成样例、安装器和 README。安装器在隔离的临时 `HOME` 中通过了首次安装和确认覆盖的基本路径，`bash -n` 也通过；但当前实现仍有两个发布前必须修复的问题：skill 仅用提示词拼接“安全路径”，不能阻止符号链接把 Read/Write 导向 `.demostory/projects/` 之外；安装器在新副本准备成功前就递归删除旧安装，复制失败会导致用户原有 skill 丢失。

另外，README 的项目本地安装命令按原文执行会复制到自身并失败；“把大目录加入 `.gitignore`”不会改变当前固定 Glob/排除规则；`source_files.path` 没有 YAML 转义协议；本地样例的 `model_version` 也违反 skill 自身的 Claude 会话身份约束。

## Narrative Findings (AI reviewer)

## Critical Issues

### CR-01: 路径防护无法阻止符号链接逃逸项目目录

**File:** `.claude/skills/demostory/references/list-show-spec.md:7`

**Issue:** `list` 会 Glob 并 Read `.demostory/projects/**/story.md`，`show` 也只清理 slug 后直接 Read 固定字符串路径；`.claude/skills/demostory/SKILL.md:78` 对 `new` 的 Write 使用相同模式。删除 `/`、`\\` 和 `..` 只能防止文本路径穿越，不能防止项目目录或 `story.md` 本身是符号链接。例如 `.demostory/projects/leak/story.md -> ~/.ssh/config` 时，`show leak` 的词法路径仍在项目目录内，但 Read 会跟随链接读取外部文件；若 `.demostory/projects/<slug>` 是指向外部目录的链接，`new` 也可能写到仓库之外。当前仅授权 Read/Glob/Write，规范没有 `lstat`、canonical path 或 no-follow 打开机制，因此“绝不读取/写入目录之外”的安全声明不可执行，属于可绕过的提示词护栏。

**Fix:** 在真正读写前加入确定性的文件系统边界检查：由受控 helper 对父目录逐段执行 `lstat`，拒绝任何符号链接，并以 canonical path 验证目标仍位于仓库根下；最终文件使用 no-follow/排他方式打开。若 Claude Code 的现有工具无法提供这些语义，应缩小安全承诺并引入只允许调用该 helper 的最小执行能力，而不是继续把字符串清理描述为完整路径隔离。至少为 `list`、`show` 和 `new` 增加符号链接逃逸回归测试。

### CR-02: 覆盖安装先删除旧目录，复制失败会造成用户数据丢失

**File:** `scripts/install-demostory-skill.sh:20`

**Issue:** 用户确认覆盖后，脚本在第 26 行直接 `rm -rf "$DEST"`，随后第 35 行才复制新版本。磁盘满、权限变化、源目录内文件不可读、进程中断或 `cp` 失败时，`set -e` 只会终止脚本，无法恢复已删除的旧安装。确认“Overwrite”并不等于确认在安装失败时永久丢失原目录；而且提示未显示将被递归删除的精确路径。该流程存在明确的数据丢失窗口。

**Fix:** 先把源目录复制到 `$DEST_ROOT` 下由 `mktemp -d` 创建的同文件系统暂存目录，验证 `SKILL.md` 和必要 reference 后，再把旧目录重命名为备份并原子替换；替换失败时回滚备份，成功后才删除备份。覆盖提示应包含 `$DEST` 的完整路径。用 trap 清理暂存目录，并增加“复制阶段失败时旧目录内容保持不变”的测试。

## Warnings

### WR-01: README 的项目本地安装命令没有目标仓库参数，按原文执行必然失败

**File:** `README.md:17`

**Issue:** 文档要求“在 DemoStory 源码仓库根目录”操作，但给出的命令是 `cp -r .claude/skills/demostory .claude/skills/`。源和目标解析为同一个目录；实际执行返回 `cp: '.claude/skills/demostory' and '.claude/skills/demostory' are the same file`。命令既没有目标仓库路径，也无法完成所描述的“复制到目标仓库”。

**Fix:** 给出带显式目标目录的可复制命令，例如 `cp -R .claude/skills/demostory /path/to/target-repo/.claude/skills/`，并先 `mkdir -p /path/to/target-repo/.claude/skills`；或者让安装脚本接受经过 canonical path 校验的 `--project /path/to/repo` 模式。同步说明命令应在哪个目录执行。

### WR-02: “加入 .gitignore”不会解决 repo too large，排错文档与扫描实现不一致

**File:** `README.md:77`

**Issue:** README 建议遇到 `repo too large` 时“将构建产物或大型依赖目录加入 `.gitignore`”。但 `.claude/skills/demostory/SKILL.md:56-57` 和 `repo-scan-rules.md:15-30` 只规定固定白名单及固定排除目录，没有读取或遵循 `.gitignore` 的步骤。用户照文档修改 `.gitignore` 后，Glob 候选数量不会因此变化，会重复得到同一错误。

**Fix:** 二选一并保持一致：让扫描流程显式读取并应用仓库 `.gitignore`；或把排错说明改为“把目录加入 `repo-scan-rules.md` 的排除目录（全局安装时修改对应 reference）”。更稳妥的是提供用户可配置的额外排除规则，并明确 100 文件上限是在排除规则应用之前还是之后计算。

### WR-03: source_files 的仓库路径未规定 YAML 转义，合法文件名可破坏 frontmatter

**File:** `.claude/skills/demostory/SKILL.md:85`

**Issue:** `demo_name` 明确要求双引号包裹并转义，但 `source_files` 只要求输出 `{path, hits}`，没有要求对 `path` 引号包裹或转义。仓库文件名可包含 `#`、冒号加空格、引号甚至换行；直接写成 `path: <原路径>` 会被 YAML 当成注释、非法映射或多行内容，导致 frontmatter 无法解析或记录错误路径。扫描对象来自当前仓库，不能假定文件名可信。

**Fix:** 规定 `path` 必须作为 YAML 双引号字符串输出，并至少转义反斜杠、双引号、换行、回车、制表符和其他控制字符；更可靠的方案是让确定性 helper 序列化 frontmatter。增加包含 `#`、`: `、引号和换行文件名的解析测试。

### WR-04: 提交的 story 样例记录了非 Claude 模型，违反生成协议并可能误导验收

**File:** `.demostory/projects/做了一个双机械臂协同叠衣服的-demo-1783933907/story.md:4`

**Issue:** 样例写入 `model_version: "codex-gpt-5"`，而 `.claude/skills/demostory/SKILL.md:84` 要求复制当前 Claude 会话身份中的模型名，不得猜测供应商或切换模型；README 也把产品描述为复用 Claude Code 宿主模型。该样例实际是离线演练产物，却具有看似由正式工作流生成的 metadata，不能作为模型身份字段正确或真实 Claude 端到端链路已运行的证据。

**Fix:** 不要把手工/其他代理生成的文件冒充正式产物。若保留 fixture，使用明确的 fixture 字段或单独测试目录，并让验证只检查结构、不将其计为真实宿主运行；真实 UAT 恢复后重新生成样例，确保 `model_version` 来自 Claude Code 会话身份。若 schema 需要兼容非 Claude 宿主，则同步放宽 SKILL 和 README，而不是只修改样例值。

---

_Reviewed: 2026-07-13T10:15:00Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
