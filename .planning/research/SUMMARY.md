# DemoStory — Research Summary

## Stack（已 verify，PyPI/official docs，2026-07）

| 维度 | 选型 | 版本 | Confidence | 理由 |
|---|---|---|---|---|
| LLM API (default) | DeepSeek V4-Pro | OpenAI-compatible API | high | 中文 SuperCLUE #1 (70.98)，性价比 ~$0.28/$0.42 per MTok，是 Claude 的 1/15 |
| LLM API (--premium) | Claude Sonnet 4.5 | via anthropic SDK | high | 外发/领导版本用，质量更稳 |
| LLM Client | anthropic SDK | ≥0.40 | high | 同一 SDK 切 base_url 即兼容 DeepSeek |
| CLI framework | click | ≥8.4.2 | high | 子命令（list/diff/archive）首选 |
| REPL | prompt_toolkit | ≥3.0.52 | high | 多行输入 + 历史 + @file completion |
| 终端美化 | rich | ≥15.0.0 | high | 流式 markdown + 表格 + panel |
| 模板 | jinja2 | ≥3.1.6 | high | prompt 复用 + `{% include %}` |
| Frontmatter | python-frontmatter | ≥1.3.0 | high | Markdown + YAML 元数据 |
| 数据校验 | pydantic | ≥2.13.4 | high | LLM 输出 schema 校验 |
| 配置 | python-dotenv | ≥1.2.2 | high | API key 管理 |
| HTTP | httpx | (anthropic 依赖) | high | — |

**明确不用的:**
- ❌ LangChain（过度工程，单文件 CLI 用不上）
- ❌ Textual（v1 用不到 split-pane，预留 v2 给 `/preview`）
- ❌ 本地模型（质量不足以做故事性内容）

## Features（按类别）

详见 `FEATURES.md`。v1 共 24 条需求，分 6 类：对话输入(3) / 故事(4) / PPT 大纲(3) / 竞品(3) / Q&A(3) / 项目库(3) / KB(3)。

## Architecture（关键决策）

- **目录布局**: `~/.demostory/{knowledge,templates,projects/<slug>/iterations/<iter_id>/}`
- **生成器**: 4 个独立 Generator（Story / Deck / Compete / Q&A），并行调用同一 LLM 客户端
- **数据流**: REPL → Orchestrator → (KB + Templates) → Generator → LLM → pydantic 校验 → 落盘 → rich 渲染
- **构建顺序**: 与 Phase 1/2/3 一一对应

详见 `ARCHITECTURE.md`。

## Watch Out For（pitfalls 摘要）

| # | 风险 | 归属 Phase |
|---|---|---|
| P1 | "假大空"输出（套话） | Phase 2 |
| P2 | 用户输入过简导致生成失败 | Phase 1 |
| P3 | LLM 厂商锁定 / 切换成本 | Phase 1（Day 1 抽象） |
| P4 | 知识库冷启动空白 | Phase 2 |
| P5 | 项目库版本膨胀 | Phase 3 |
| P6 | 终端中文 + ANSI 兼容 | Phase 1 |

详见 `PITFALLS.md`。

## Gaps（已知未验证项）

- **DeepSeek OpenAI-compatible 端点在长流式会话下的稳定性** — 需要 Phase 1 实跑验证
- **Claude Opus 4.8（SDK 文档中的 id）是否通用可用** — 受 gating 影响，Phase 1 走 Sonnet 4.5 更稳
- **Windows 终端 ANSI 行为** — v1 主目标 macOS/Linux，README 注明 Windows 不全兼容

---
*Last updated: 2026-07-13, lite-mode research (1 stack agent + 主流程 3 个维度派生)*