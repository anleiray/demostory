# DemoStory — Architecture

> ⚠️ **SUPERSEDED (2026-07-13):** Phase 1 决定 DemoStory 是 Claude Code skill，不再有独立的 CLI Layer / Orchestrator / Generator / LLM Client。下游架构见 `.planning/phases/01-terminal-skeleton/01-CONTEXT.md`。
>
> 仍有效的部分：项目目录布局 `projects/<slug>/iterations/<iter_id>/` 的概念（Phase 3 落地时再细化）。

## 组件边界（archive）

```
┌─────────────────────────────────────────────────┐
│  CLI Layer (click + prompt_toolkit REPL)        │
│  - 解析用户命令、@file 语法、历史导航           │
└─────────────────┬───────────────────────────────┘
                  │
┌─────────────────▼───────────────────────────────┐
│  Orchestrator (对话循环主控)                    │
│  - 接收用户输入 → 调度 prompt 模板 → 调度 LLM   │
└─────┬───────────┬───────────┬───────────┬───────┘
      │           │           │           │
┌─────▼────┐ ┌───▼────┐ ┌───▼────┐ ┌────▼─────┐
│ Story    │ │ Deck   │ │ Compete│ │ Q&A      │
│ Generator│ │ Gen    │ │ Gen    │ │ Gen      │
└─────┬────┘ └────┬───┘ └────┬───┘ └────┬─────┘
      │           │          │           │
      └───────────┴──────────┴───────────┘
                  │
┌─────────────────▼───────────────────────────────┐
│  LLM Client (anthropic SDK + DeepSeek 后端)     │
│  - 流式输出、token 计数、重试                   │
└─────────────────┬───────────────────────────────┘
                  │
┌─────────────────▼───────────────────────────────┐
│  Storage (本地 Markdown + frontmatter)          │
│  ~/.demostory/                                  │
│   ├─ knowledge/   (领域 KB，用户可扩展)         │
│   ├─ templates/   (Jinja2 模板)                 │
│   └─ projects/<slug>/                           │
│       └─ iterations/<iter_id>/                  │
│           ├─ input.yaml   (原始 demo 描述)      │
│           ├─ story.md                          │
│           ├─ ppt-outline.md                    │
│           ├─ competition.md                    │
│           ├─ qa-leadership.md                  │
│           └─ qa-customer.md                    │
└─────────────────────────────────────────────────┘
```

## 数据流

1. **输入**: REPL 接收 demo 描述（自由文本 + 可选 @file 链接）
2. **提取**: Orchestrator 提取关键字段（动作类型 / 技术点 / 目标场景）
3. **检索**: 根据动作类型从 `knowledge/` + `templates/` 加载相关上下文
4. **生成**: 4 个 Generator 并行调用 LLM，每个生成对应 Markdown
5. **校验**: pydantic 校验输出 schema（必需字段、长度范围）
6. **持久化**: 写入 `projects/<slug>/iterations/<iter_id>/`
7. **展示**: rich 流式渲染给用户

## 构建顺序（与 Phase 对应）

- **Phase 1**: CLI Layer + Orchestrator 骨架 + Story Generator + Storage 基础 + 1 个 LLM 客户端
- **Phase 2**: Deck/Compete/Q&A Generator + Knowledge/Templates 加载器
- **Phase 3**: 项目库迭代机制（diff / 微调 / 版本管理）+ 受众切换

## 关键依赖图

```
anthropic SDK ─┬─→ DeepSeek (default, 性价比)
               └─→ Claude Sonnet 4.5 (--premium, 受众外发)
```

LLM 客户端通过 `anthropic` SDK 的 OpenAI 兼容 base_url 切到 DeepSeek，零额外依赖。

---
*Lite-mode derivation, 2026-07-13*