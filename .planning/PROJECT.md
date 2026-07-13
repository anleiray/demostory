# DemoStory — 具身智能 Demo 创意生成器

## What This Is

DemoStory 是一个 **Claude Code skill**：技术人员在 Claude Code 对话框里输入 `/demostory <描述>`，skill 直接基于 Claude Code 自身的模型（Opus 4.8）+ Read/Grep/Glob 工具扫描**当前打开的代码仓库**，抓出真实的 demo 技术细节，再产出**叙事故事 + PPT 大纲 + 竞品对比 + 领导/客户预演 Q&A** 一整套 Markdown 材料。

> **架构重大调整（2026-07-13）：** 之前 Phase 0 假设是"独立 Python CLI 工具"，Phase 1 discuss-phase 推翻——DemoStory 实际形态是 Claude Code skill，复用宿主 REPL/渲染/模型，不需要独立 LLM API key。详细决策见 `.planning/phases/01-terminal-skeleton/01-CONTEXT.md`。

使用者是公司内部的技术人员，受众是领导与客户；核心目标是让"已被别人做过的 demo"在叙事上具备独特性与记忆点，从而支撑项目继续立项、客户继续买单。

## Core Value

**让领导/客户听过一次就记住** — 在不增加技术工作量的前提下，把"功能已完成"的 demo 包装成"有故事、有差异化、有远见"的项目汇报材料。

## Requirements

### Validated

（暂无 — 等待 v1 交付后验证）

### Active

- [ ] 技术员能用对话方式输入 demo 描述（或上传视频/文档链接）
- [ ] 系统产出结构化叙事文档（一句话定位 + 故事弧 + 情感钩子）
- [ ] 系统产出 PPT/路演大纲（每页标题 + 重点 + 推荐图/视频点）
- [ ] 系统产出竞品对比表（别人怎么做 / 我们怎么做差异化）
- [ ] 系统模拟领导/客户的尖锐提问并预演回答
- [ ] 生成的文档可保存到项目库，支持查看、迭代、重新生成不同版本
- [ ] 内置具身智能领域知识库（行业术语、客户画像、常见技术点）
- [ ] 内置 demo 故事模板库（不同 demo 类型对应的叙事骨架）
- [ ] 竞品扫描：拉取近期同类 demo 信息并总结差异化建议

### Out of Scope

- 实际生成 PPT 文件（.pptx）— v1 只产出 Markdown 大纲，人工导入工具
- 自动剪辑/合成 demo 视频 — v1 不涉及视频生成
- 多语言实时翻译 — v1 只产出中文，英文版延后
- 真实接入企业内部项目库（Git/Notion）— v1 只做本地文件库
- 替换演示者的现场演讲 — 系统辅助，人工最终呈现
- 客户跟进 CRM — 销售侧不在 v1 范围

## Context

**用户场景**：公司是具身智能公司，正在做大量 demo（叠衣服、倒水、装配、巡检等）。这些 demo 多数情况下别人已经做过，但公司需要持续给客户讲"创新性 + 故事性"以争取资源。

**使用者**：内部技术人员（熟悉 demo 内容，不一定擅长讲故事/写文案）。

**受众**：公司领导（决定项目是否继续投入）+ 客户（决定是否买单/合作）。

**典型痛点**：
1. demo 已经做完，但汇报时说不出"独家亮点"
2. 不知道客户/领导会问什么尖锐问题，准备不足
3. 每个 demo 都要从零想故事，重复工作量大
4. 套用 AI 直接生成的内容"假大空"，缺乏领域感

## Constraints

- **形式**：Claude Code skill（`.claude/skills/demostory/`），不是独立 CLI 工具；不做 Web UI
- **AI 模型**：复用 Claude Code 宿主模型（默认 Opus 4.8）；不引入独立 LLM API key
- **语言**：v1 中文优先
- **环境**：在用户已经安装 Claude Code 的本地环境运行；不需要服务端部署
- **存储**：仓库内 `.demostory/` 目录（Markdown + frontmatter）；不依赖云端
- **范围**：不增加实际 demo 工作量是硬性约束 — 产品的全部价值在"包装"而非"重做"

## Key Decisions

| 决策 | 理由 | 结果 |
|------|------|------|
| **Claude Code skill 而非独立 CLI** | 复用 Claude Code 宿主 REPL/渲染/模型（Opus 4.8），零额外环境依赖；能直接扫描当前仓库抓真实技术细节 | ✓ Confirmed (2026-07-13) |
| **复用宿主模型而非独立 LLM API** | 不引入额外 token 成本；Claude Code 已带文件读取/grep/glob 工具；不需要 SDK | ✓ Confirmed (2026-07-13) |
| 终端 Agent 而非 Web 应用 | 目标用户已经习惯 Claude Code 类交互；启动门槛零 | ✓ Confirmed |
| 输出 Markdown 而非 PPT 文件 | PPT 排版需要人工审美介入；Markdown 便于 AI 生成 + 人工二次编辑 | ✓ Confirmed |
| v1 聚焦"包装"而非"重做" | 硬约束：不能增加 demo 工作量；产品的全部价值在叙事层面 | ✓ Confirmed |
| 内置领域知识库 + 模板库 | 与"裸调 LLM"差异化的核心壁垒，避免假大空 | ✓ Confirmed |
| 项目库 + 迭代机制 | 同一 demo 可多次生成不同版本（对内/对外/对领导/对客户） | ✓ Confirmed |
| 产物存仓库内 `.demostory/` | 跟 demo 代码一起 review/commit，方便领导看 PR 时直接读 | ✓ Confirmed (2026-07-13) |
| 命令极简（new / list / show / iterate） | 少命令让 Claude 内部判断；不预设细分子命令 | ✓ Confirmed (2026-07-13) |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-07-10 after initialization*