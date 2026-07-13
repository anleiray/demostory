# DemoStory — Roadmap

**Phases:** 3 | **Requirements:** 24 (v1) | **Granularity:** Coarse | **Mode:** MVP (vertical slice per phase)

## Phase 1: Claude Code skill 骨架 + 仓库扫描 + Story 生成

**Goal:** 跑得通的 Claude Code skill——`/demostory new <demo 描述>` 在 Claude Code 对话框里直接调用，skill 通过 Read/Grep/Glob 扫当前仓库抓技术细节，产出"一句话定位 + 故事弧 + 情感钩子"三段 Markdown 落盘到 `.demostory/projects/<slug>/story.md`。验证"Claude Code skill + 仓库扫描 + Markdown 持久化"主链路通。

**Mode:** mvp

**Requirements:** INPUT-01, INPUT-03, STORY-01, STORY-02, STORY-03, STORY-04, LIB-01

**Plans:** 3/6 plans complete

Plans:
**Wave 1**

- [x] 01-01-PLAN.md — Walking Skeleton: SKILL.md + repo-scan-rules.md + first end-to-end /demostory new run

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 01-02-PLAN.md — /demostory list and /demostory show real workflows + list-show-spec reference

**Wave 3** *(blocked on Wave 2 completion)*

- [x] 01-03-PLAN.md — Global installer script + README + final ROADMAP success criteria verification

**Wave 4** *(gap closure; blocked on original Phase 1 execution)*

- [ ] 01-04-PLAN.md — Deterministic no-follow story storage helper + YAML serialization + security regression tests

**Wave 5** *(blocked on Wave 4 completion)*

- [ ] 01-05-PLAN.md — Transactional installer rollback + failure injection tests + README/fixture corrections

**Wave 6** *(human checkpoint; blocked on Waves 4 and 5)*

- [ ] 01-06-PLAN.md — Real Claude Code new/list/show UAT when the external service is available

**Success Criteria:**

1. skill 安装后（双装：全局 `~/.claude/skills/demostory/` + 项目本地 `.claude/skills/demostory/`），用户在任何仓库里打开 Claude Code 都能触发 `/demostory`
2. `/demostory new <demo 描述>` 触发后，skill 用 Glob 找候选源文件（白名单：`.py` / `.cpp` / `.h` / `.hpp` / `.md` / `.yaml` / `.toml` / `package.json` / `CMakeLists.txt`，排除 `.planning/` / `.git/` / `node_modules/` / `__pycache__/` / `.venv/`），Grep 找技术关键词（ROS/机械臂/抓取/力控 等），取 Top-5 文件作为 prompt 上下文
3. Claude 基于这些上下文产出 `.demostory/projects/<slug>/story.md`，含 YAML frontmatter（demo_name / created_at / model_version / source_files 列表）+ 三段 Markdown
4. 如果用户描述过简，输出顶部追加 `## ⚠ 信息不足提示` 段，列出哪些字段是 Claude 假设的
5. `/demostory list` 列出当前仓库 `.demostory/projects/` 下所有项目（含 frontmatter 摘要）
6. `/demostory show <slug>` 显示指定项目的完整 story.md
7. README 写明：skill 安装方式、命令清单、frontmatter schema、已知限制

---

## Phase 2: 知识库 + 四类输出生成器

**Goal:** 把 Phase 1 的"一个叙事输出"扩展为"四个并行的故事性输出"，并接上领域知识库让输出不再假大空。

**Mode:** mvp

**Requirements:** INPUT-02, DECK-01, DECK-02, DECK-03, COMPETE-01, COMPETE-02, COMPETE-03, QA-01, QA-02, QA-03, KB-01, KB-02, KB-03, STORY-04 (强化)

**Success Criteria:**

1. 同一份 `/demostory new` 触发后，skill 同时产出 4 个 Markdown：`ppt-outline.md` / `competition.md` / `qa-leadership.md` / `qa-customer.md`，与 `story.md` 一起落在 `projects/<slug>/` 下
2. skill 内置 reference 文件：≥3 个具身智能 demo 类型模板（叠衣服类、倒水类、装配类），每类有专属叙事骨架；≥30 条具身智能术语词典；≥2 类客户画像
3. 竞品对比部分基于内置 reference + 用户粘贴链接，产出结构化表格
4. Q&A 至少每边 5 个尖锐问题 + 建议回答要点
5. 用户可指定"对领导版"或"对客户版"，PPT 大纲和 Q&A 自动切换视角（通过指令中的关键词触发："给客户讲" / "给领导汇报"）
6. reference 文件存放在 skill 内部 `references/` 目录，全局装时用户可手工扩展

**reference vs prompt 模板：** skill 形态下不需要 jinja2，reference 直接是 Markdown 文件让 Claude Read 后用作上下文

---

## Phase 3: 项目库 + 迭代机制 + 受众切换

**Goal:** 完整闭环——同一 demo 可生成多个版本（对内/对外/对领导/对客户），历史可追溯、可对比、可基于旧版本微调重生成。

**Mode:** mvp

**Requirements:** LIB-02, LIB-03, INPUT-03 (强化)

**Success Criteria:**

1. 同一 demo 可基于上一次生成结果，标注改动指令（"Q&A 再尖锐一些"/"叙事更聚焦工业客户"），产出 v2
2. `demostory list` 列出所有项目 + 版本号
3. `demostory diff <project> v1 v2` 输出两版差异（基于统一 diff）
4. 项目目录下有 `versions/` 子目录，每次生成新版本
5. 文档间互相链接（story.md 头部引用同版本的 ppt-outline.md / qa-*.md）
6. 支持删除/归档项目

**收尾:** 写 README + demo 录屏 GIF + 用户使用手册（终端输出风格）

---

## Phase Dependencies

```
Phase 1 ──▶ Phase 2 ──▶ Phase 3
   │           │           │
   └───────────┴───────────┘
            （都在同一终端 Agent 中迭代）
```

每个 Phase 都是端到端可用的——Phase 1 结束时已经能产出可用的叙事；Phase 2 加输出类型；Phase 3 加版本管理。

## Anti-Goals (hard constraints across all phases)

- ❌ 不做 Web UI
- ❌ 不重做 demo、不替代表演者
- ❌ v1 不生成 .pptx / 不剪辑视频
- ❌ v1 不接企业内部项目库
- ❌ 不调用本地模型

---
*Last updated: 2026-07-13 after lite-mode roadmap creation*
