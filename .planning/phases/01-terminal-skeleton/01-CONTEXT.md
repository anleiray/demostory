# Phase 1: 终端骨架 + LLM 接入 + 对话循环 - Context

**Gathered:** 2026-07-13
**Status:** Ready for planning

<domain>
## Phase Boundary

**产品形态重大修正（2026-07-13）：** DemoStory 不是独立的终端 CLI 工具，而是 **Claude Code 里的一个 skill**。用户在 Claude Code 对话框里输入 `/demostory <描述>`，由 Claude 直接基于 Claude Code 自身的模型（Opus 4.8 / Sonnet 4.5）调用 Read/Grep/Glob 工具扫描当前仓库，再产出叙事 Markdown。

Phase 1 交付：能在 Claude Code 里跑通的 `/demostory new <demo 描述>` 斜杠命令，扫描当前仓库补充技术细节，产出"一句话定位 + 故事弧 + 情感钩子"三段 Markdown，落盘到仓库内的 `.demostory/projects/<slug>/story.md`，含 YAML frontmatter 元数据（demo 名、生成时间、Claude 模型版本）。二次进入 `/demostory list` 能查看历史项目。

验证"Claude Code skill + 当前仓库扫描 + 本地 Markdown 持久化"这条主链路通。

</domain>

<decisions>
## Implementation Decisions

### 产品形态（推翻之前假设）
- **D-01:** DemoStory = Claude Code skill，不是独立 Python 包
- **D-02:** 复用 Claude Code 自带的 REPL、渲染、模型（Opus 4.8 默认），不引入 click / prompt_toolkit / rich / 独立 LLM API
- **D-03:** skill 文件双装：全局 `~/.claude/skills/demostory/`（用户级）+ 项目本地 `.claude/skills/demostory/`（项目级可选覆盖）

### 触发与命令设计
- **D-04:** 命令极简：`/demostory new <描述>` 一次性出 story，`/demostory list` / `/demostory show <slug>` / `/demostory iterate <slug> <改动指令>`（Phase 1 仅实现 new + list + show）
- **D-05:** 不预设子命令清单（不要 `/demostory story` / `/demostory ppt` 之类的细分），由 Claude 内部根据用户描述自动判断要产哪些产物

### 产物存放
- **D-06:** 所有生成产物落在仓库内 `.demostory/` 目录下（不走 `~/.demostory/`）
- **D-07:** `.demostory/` 加入 `.gitignore` 之外的选择——用户决定是否纳入 git（v1 不强制，建议 git 跟踪方便对比）
- **D-08:** 目录结构：`.demostory/projects/<slug>/story.md`（Phase 1 单文件）；frontmatter 含 `demo_name` / `created_at` / `model_version` / `source_files`（扫描了哪些代码文件）

### 仓库扫描策略
- **D-09:** 默认扫描范围：仓库根目录下所有非 `.git/` / `node_modules/` / `__pycache__/` / `.venv/` 的源代码文件
- **D-10:** 用 Glob 找文件扩展名白名单（Phase 1：`.py` / `.cpp` / `.h` / `.hpp` / `.md` / `.yaml` / `.toml` / `package.json` / `CMakeLists.txt`），后续 Phase 可由用户扩展
- **D-11:** 用 Grep 找技术关键词（"ROS" / "机械臂" / "抓取" / "力控" / "双机械臂" / "灵巧手" / "感知" 等），命中文件优先纳入 prompt 上下文
- **D-12:** 单次生成最多引用 5 个源码文件 + 2 个配置文件作为 prompt 上下文（避免 token 爆炸），按 grep 命中数排序取 Top-N

### 输入校验
- **D-13:** 不做强校验。输入过简时（如只输入 `/demostory new 做了一个叠衣服的`），Claude 直接基于常识 + 仓库扫描补全，并在产出 Markdown 顶部加一段 `## ⚠ 信息不足提示`，列出哪些字段是 Claude 假设的
- **D-14:** 不做"REPL 反问补充"流程——Claude Code 的对话本质就是反问，用户可以直接在对话里补充

### 错误处理
- **D-15:** 复用 Claude Code 自带的错误处理：Read 失败 → Claude 决定怎么 fallback；token 超限 → 自动截断仓库扫描结果到 Top-5
- **D-16:** 不实现 retry / fallback 到其他 LLM 厂商——这是 Claude Code 的职责，skill 层不需要重复造轮子

### Claude's Discretion
- frontmatter 字段的具体命名（建议 snake_case 但不必严格）
- 项目 slug 生成规则（建议基于 demo 描述的前 20 字符 + 时间戳，但可调）
- rich 渲染的具体样式（不适用——用 Claude Code 内置的 Markdown 渲染）
- 知识库的内置内容（Phase 2 才需要，Phase 1 只生成产物）
- 受众切换的具体 prompt 措辞（Phase 1 不区分受众，默认中性）

</decisions>

<specifics>
## Specific Ideas

- **"Claude Code 里的斜杠命令"**——触发体验要像 Claude Code 自带的 `/init` / `/help` 那样自然
- **"能扫代码仓库"**——这是核心卖点，让生成的故事里有真实的"双机械臂协同、ROS2 控制栈"等技术细节，而不是空泛的"智能化"
- **"少命令"**——用户不想记 `/demostory story` / `/demostory ppt` 之类的细分命令，应该让 Claude 判断
- **仓库内 .demostory/**——让 demo 故事跟代码一起 review、一起 commit，方便领导看 PR 时直接读
- **D-13 的"⚠ 信息不足提示"**——避免 Claude 假装确信，这是避免"假大空"的第一道防线（pitfall P1 的早期信号）

</specifics>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### 项目定义
- `.planning/PROJECT.md` — 产品定义、Core Value、用户场景、9 条 Active 需求、6 条 Out-of-Scope、6 条 Key Decisions、6 条 Constraints
- `.planning/REQUIREMENTS.md` — 23 条 v1 需求分 6 类（INPUT/STORY/DECK/COMPETE/QA/LIB/KB）+ REQ-ID + Phase 映射

### Phase 1 范围（不可改）
- `.planning/ROADMAP.md` Phase 1 节 — 终端骨架 + LLM 接入 + 对话循环的成功标准

### 研究结论（stack 部分已被推翻；仅保留 pitfall 部分）
- `.planning/research/PITFALLS.md` — P1"假大空"（D-13 信息不足提示直接应对）、P2 输入过简（D-13 已 lock）、P6 终端 ANSI（已不适用——用 Claude Code 内置渲染）

### Claude Code skill 编写规范（外部）
- https://docs.claude.com/en/docs/claude-code/skills.md — skill 文件结构、frontmatter、双装机制、工具权限声明

### 已知约束（外部）
- 当前模型 Opus 4.8 (`claude-opus-4-8[1m]`)；如未来 Sonnet 5 上线，skill 内 prompt 应保持模型无关

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- 当前仓库 `.planning/` 已有的所有文档（PROJECT/REQUIREMENTS/ROADMAP/STATE/research/*）——skill 内部 prompt 可直接 `@` 引用
- `.planning/research/PITFALLS.md` 中的"避免假大空"规则——可作为 skill prompt 的内置约束
- 当前 git 历史（`02e1edb`、`9ff1065`）——可用作 commit 规范参考

### Established Patterns
- 项目用中文优先 v1（PROJECT.md 约束）——skill 输出默认中文
- Markdown + frontmatter 持久化（PROJECT.md、REQUIREMENTS.md 都遵循）——产物也用同样模式
- Git commit message 风格（`docs: ...` / `chore: ...`）——产物 commit 可沿用

### Integration Points
- Claude Code skill 系统：`.claude/skills/demostory/SKILL.md` + 可选 reference files
- 当前仓库根目录：skill 在此仓库运行时会扫到 `.planning/` 文件夹，需要在 D-10 的扩展名白名单中排除 `.planning/`，避免污染 prompt 上下文
- `.gitignore`：需要新增 `.demostory/` 排除项（D-07 决定后）

</code_context>

<deferred>
## Deferred Ideas

- **DeepSeek / Claude API 直连**（被 D-02 推翻）——Claude Code skill 复用宿主模型
- **Textual TUI**（之前 stack research 推荐 v2 用）——不适用，Claude Code 是宿主
- **Phase 1 内做版本管理**——保持 Phase 3 边界不动
- **实时联网竞品扫描**——v1 用知识库 + 用户粘贴，参见 PROJECT.md v2 节
- **Windows 终端 ANSI 兼容**（pitfall P6）——不适用，复用 Claude Code 渲染

---

*Phase: 01-terminal-skeleton*
*Context gathered: 2026-07-13*
</content>