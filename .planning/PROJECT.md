# DemoStory — 具身智能 Demo 创意生成器

## What This Is

DemoStory 是一个面向具身智能公司的**终端对话式 Agent**：技术人员用对话方式描述或上传现有 demo（叠衣服、倒水、抓取等），系统结合具身智能领域知识库与故事模板，自动产出**叙事故事 + PPT 大纲 + 竞品对比 + 领导/客户预演 Q&A** 一整套可拿去汇报的材料。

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

- **形式**：终端对话式 Agent（像 Claude Code 这样的交互形态，不做 Web UI）
- **AI 模型**：通过大模型 API 调用（具体厂商待定：Claude / DeepSeek / 通义等）
- **语言**：v1 中文优先
- **环境**：本地运行，不需要服务端部署
- **存储**：本地文件库（Markdown / JSON），不依赖云端
- **范围**：不增加实际 demo 工作量是硬性约束 — 产品的全部价值在"包装"而非"重做"

## Key Decisions

| 决策 | 理由 | 结果 |
|------|------|------|
| 终端 Agent 而非 Web 应用 | 与 Claude Code 同类交互形态，符合目标用户使用习惯；启动门槛低 | — Pending |
| 调用大模型 API 而非本地模型 | 本地模型质量不足以做"故事性"内容；调用 API 成本可控 | — Pending |
| 输出 Markdown 而非 PPT 文件 | PPT 排版需要人工审美介入；Markdown 便于 AI 生成 + 人工二次编辑 | — Pending |
| v1 聚焦"包装"而非"重做" | 硬约束：不能增加 demo 工作量；产品的全部价值在叙事层面 | — Pending |
| 内置领域知识库 + 模板库 | 与"裸调 LLM"差异化的核心壁垒，避免假大空 | — Pending |
| 项目库 + 迭代机制 | 同一 demo 可多次生成不同版本（对内/对外/对领导/对客户） | — Pending |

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