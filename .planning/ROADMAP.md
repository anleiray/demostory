# DemoStory — Roadmap

**Phases:** 3 | **Requirements:** 24 (v1) | **Granularity:** Coarse | **Mode:** MVP (vertical slice per phase)

## Phase 1: 终端骨架 + LLM 接入 + 对话循环

**Goal:** 跑得通的"对话式终端 Agent"骨架——输入 demo 描述，得到一份叙事故事 Markdown。验证"调用 LLM API + 本地 Markdown 持久化"这条主链路通。

**Mode:** mvp

**Requirements:** INPUT-01, INPUT-03, STORY-01, STORY-02, STORY-03, STORY-04, LIB-01

**Success Criteria:**
1. 用户在终端启动 `demostory`，进入 REPL 对话循环
2. 用户输入一段 demo 描述（含动作类型、技术点、目标场景），Agent 调用 LLM API 返回"一句话定位 + 故事弧 + 情感钩子"三段 Markdown
3. 生成结果落盘为 `.planning/projects/<id>/story.md`，含 YAML frontmatter（demo 名、生成时间、模型版本）
4. 二次启动时，能列出历史项目并查看
5. README 写明：选型了哪家 LLM、为什么、token 单次消耗多少

**Stack 决策点（Phase 1 结束前定）:** LLM 厂商、CLI 框架、Markdown frontmatter 库

---

## Phase 2: 知识库 + 故事模板 + 四类输出生成器

**Goal:** 把 Phase 1 的"一个叙事输出"扩展为"四个并行的故事性输出"，并接上领域知识库让输出不再假大空。

**Mode:** mvp

**Requirements:** INPUT-02, DECK-01, DECK-02, DECK-03, COMPETE-01, COMPETE-02, COMPETE-03, QA-01, QA-02, QA-03, KB-01, KB-02, KB-03, STORY-04 (强化)

**Success Criteria:**
1. 同一份 demo 描述输入后，Agent 同时产出 4 个 Markdown：`ppt-outline.md` / `competition.md` / `qa-leadership.md` / `qa-customer.md`
2. 内置至少 3 个具身智能 demo 类型模板（叠衣服类、倒水类、装配类），每类有专属叙事骨架
3. 内置具身智能术语词典（≥30 条）+ 客户画像（≥2 类）
4. 竞品对比部分能基于内置知识库+用户提供链接，产出结构化表格
5. Q&A 至少每边 5 个尖锐问题 + 建议回答要点
6. 用户可指定"对领导版"或"对客户版"，PPT 大纲和 Q&A 自动切换视角

**模板与知识库的存储:** `kb/` 目录下 YAML/Markdown 文件，用户可手工添加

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