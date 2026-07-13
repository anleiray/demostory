# Technology Stack — DemoStory

**Project:** DemoStory (具身智能 demo 创意生成器, terminal-style agent)
**Researched:** 2026-07-13
**Mode:** yolo + balanced model profile | Python-only, local CLI

---

> ⚠️ **SUPERSEDED (2026-07-13):** Phase 1 discuss-phase 决定 DemoStory 是 Claude Code skill，不再是独立 Python CLI 工具。本文档的栈选型（DeepSeek V4-Pro / anthropic SDK / click / prompt_toolkit / rich / Jinja2 / frontmatter / pydantic）整体不适用。
>
> **新形态下不再需要：**
> - LLM 选型（DeepSeek / Claude）—— 复用 Claude Code 宿主模型（Opus 4.8）
> - CLI 框架（click / prompt_toolkit）—— Claude Code 自带 REPL
> - 终端美化（rich）—— Claude Code 自带渲染
> - Prompt 模板引擎（Jinja2）—— Claude 直接读 Markdown reference 文件
> - Frontmatter 库（python-frontmatter）—— Claude 自己读写 YAML
> - 数据校验（pydantic）—— Claude 自己保证 schema
>
> **仍有效的部分：**
> - "避免假大空"的 prompt 工程策略（参见 PITFALLS.md P1）
> - 输入过简的处理思路（参见 PITFALLS.md P2）
>
> 替代栈信息见 `.planning/phases/01-terminal-skeleton/01-CONTEXT.md` decisions D-01 ~ D-16。
>
> 以下为历史 archive 内容。
>
> ---

## 1. LLM API 选型

**推荐:DeepSeek V4 系列 (主) + Claude Sonnet 4.5 (备/高质量路径)** — confidence: HIGH

| 维度 | DeepSeek V4-Pro | DeepSeek V4-Flash | Claude Sonnet 4.5 | Qwen3-Max |
|------|-----------------|-------------------|-------------------|-----------|
| 中文质量(2026) | #1 SuperCLUE 70.98 | #2 SuperCLUE 68.82 | 强但非中文专精 | 中上 |
| 输入价格($/MTok) | ~0.28 (cache miss) | ~0.07 | 3.00 | ~0.30 |
| 输出价格($/MTok) | ~0.42 | 0.28 | 15.00 | ~1.20 |
| Tool use | 支持 | 支持 | 支持(原生最佳) | 支持 |
| 中文叙事/文学性 | 强(国内领先) | 良好 | 强但更"翻译腔" | 强 |

**理由 (WHY):**
- **叙事文案是核心价值**,中文文学性/术语自然度最重要 → DeepSeek V4 中文榜单 #1,且价格仅为 Claude 的 ~1/15。
- **Tool use 需求真实存在**:多步生成(初稿→自检→修订)、文件读取、模板加载都需要 function calling — DeepSeek/Claude/Qwen 均支持。
- **双模型策略**:v1 默认走 DeepSeek V4-Pro(性价比);对领导/客户对外稿件,可加 `--premium` flag 切到 Claude Sonnet 4.5 重生成。同一 SDK 可通过 OpenAI-compatible 协议访问 DeepSeek,无需额外依赖。
- **不用 GPT-5.x**:价格高、中文不如 DeepSeek;**不用 Qwen 作主选**:价格优势不如 DeepSeek,生态/OpenAI 兼容层成熟度略弱。

---

## 2. Terminal Agent 框架

**推荐:Anthropic SDK + 自管 REPL 循环 + prompt_toolkit** — confidence: HIGH

```text
不用 LangChain  → 体积大/抽象泄漏,CLI 场景过度工程
不用 Click 单独 → Click 适合子命令分发,不适合 REPL 交互
不用 Textual    → 适合 dashboard/dashboard-like 多面板;Claude Code 风格的纯命令行 REPL 反而更贴合
```

**组件:**

| 库 | 版本 | 角色 |
|----|------|------|
| `anthropic` | >=0.116.0 | 主 LLM SDK(同时支持 OpenAI 兼容 DeepSeek,见 §1) |
| `click` | >=8.4.2 | `demostory` 入口 + 子命令(`new/list/show/regen/export`) |
| `prompt-toolkit` | >=3.0.52 | REPL 多行输入、历史、自动补全、`@` 文件引用 |
| `rich` | >=15.0.0 | 流式 markdown 渲染、表格、面板、spinner、语法高亮 |
| `httpx` | >=0.28.1 | DeepSeek / 竞品抓取(anthropic SDK 内部已带) |

**REPL 模式**(核心循环,~30 行):
```python
while True:
    user_input = session.prompt(">>> ")              # prompt_toolkit
    if user_input in ("/exit", "/quit"): break
    stream = client.messages.stream(                 # anthropic
        model=cfg.model, max_tokens=4096,
        system=load_system_prompt(),
        tools=tool_schemas,
        messages=conversation,
    )
    with console.status("[bold green]生成中..."):     # rich
        for text in stream.text_stream:
            console.print(text, end="", highlight=False)
    conversation.append({"role": "assistant", "content": [...]})
```

---

## 3. 本地 Markdown 文件库目录结构

**推荐结构** — confidence: MEDIUM(项目早期约定)

```
~/.demostory/                          # 库根(可配置 DEMOSTORY_HOME 覆盖)
├── config.toml                        # API keys、默认 model、路径
├── knowledge/                         # 具身智能领域知识库(只读,版本控制)
│   ├── terminology.md                 # 行业术语(关节/灵巧手/VLA/IL...)
│   ├── personas/
│   │   ├── executives.md              # 领导画像+关注点
│   │   └── customers.md               # 客户画像+常见顾虑
│   └── competitors/
│       ├── 1x-neo.md
│       ├── figure-helix.md
│       └── ...
├── templates/                         # 故事/PPT/Q&A 骨架(用户可编辑)
│   ├── story_arcs/
│   │   ├── problem_solution.md
│   │   ├── underdog_breakthrough.md
│   │   └── paradigm_shift.md
│   ├── ppt_outline.md
│   ├── qa_simulator.md
│   └── competitor_table.md
└── projects/                          # 用户的具体 demo 项目
    └── {slug}/                        # 例:folding-laundry-2026q3
        ├── project.json               # 元数据:input/created/iterations/model
        ├── input/
        │   ├── description.md         # 技术员原始描述
        │   └── assets/                # 视频链接/PDF/截图引用
        ├── iterations/
        │   └── {iter_id}/             # 每次 regen = 一个 iter
        │       ├── meta.json          # 模型/模板版本/时间戳
        │       ├── narrative.md       # 叙事文档
        │       ├── ppt-outline.md     # PPT 大纲
        │       ├── qa.md              # 领导/客户 Q&A
        │       └── competitor.md      # 竞品对比
        └── exports/                   # 未来可放 .pptx 转换产物
```

**关键约定:**每次 `regen` 创建新 iteration,旧版本保留(可对比/diff/回滚)。

---

## 4. Prompt 编排

**推荐:Jinja2 + YAML frontmatter 混合** — confidence: HIGH

```text
不用 纯 f-string  → 无法表达 control flow / list 展开,模板会写成意大利面
不用 仅 YAML      → 长 prompt (>2KB) 缺换行/可读性
```

**模板文件结构**(例 `templates/story_arcs/problem_solution.md`):
```markdown
---
id: problem_solution
version: 1
description: "痛点—方案—验证三段式,适合工业场景 demo"
inputs:
  - demo_name
  - target_customer
  - pain_point
  - our_advantage
output: narrative
---
你是一位顶级的科技品牌叙事专家...
{% include "_style_zh.md.j2" %}

## demo 概览
名称:{{ demo_name }} | 目标客户:{{ target_customer }}

## 三段式结构
1. 痛点锚定:{{ pain_point }}
2. 差异化方案:{{ our_advantage }}
3. ...
```

**运行时:**
- `python-frontmatter>=1.3.0` 解析 YAML frontmatter + body
- `jinja2>=3.1.6` 渲染 body(支持 `{% include %}` 共享片段)
- `pydantic>=2.13.4` 校验 frontmatter schema(模板版本、必填 inputs)

**4 类输出统一抽象为:**`(template_id, inputs: dict) → str`。CLI 调用:`demostory gen narrative --template problem_solution --input demo.json`。

---

## 5. CLI UX

**推荐:rich(必备) + prompt_toolkit(必备) + textual(可选 v2)** — confidence: HIGH

| 库 | 必要性 | 用在何处 |
|----|--------|----------|
| `rich>=15.0.0` | **必备** | 流式 markdown 实时渲染、表格(竞品对比)/面板/spinner/语法高亮 |
| `prompt_toolkit>=3.0.52` | **必备** | 多行 REPL、历史(`/`命令)、`@file` 补全、sticky 提示符 |
| `textual>=8.2.8` | 推迟 | v1 不需要 — Claude Code 风格的纯文本 REPL 已足够;Textual 适合 v2 加 /preview 命令时的分屏(左边模板 diff、右边 LLM 输出) |

**不做的事:**
- 不用 curses/raw TUI(Windows 兼容性差)
- 不用 tqdm(rich 的 `console.status` 更好看)
- 不用 colorama(rich 在 Windows 10+ 自带 ANSI)

---

## 项目骨架 (skeleton)

```
demostory/
├── pyproject.toml                     # PEP 621,可选 uv 管理
├── README.md
├── src/demostory/
│   ├── __init__.py
│   ├── __main__.py                    # python -m demostory
│   ├── cli.py                         # click 入口 + 子命令
│   ├── repl.py                        # prompt_toolkit REPL 主循环
│   ├── llm/
│   │   ├── client.py                  # anthropic.Anthropic 单例
│   │   ├── deepseek.py                # OpenAI 兼容层(同 SDK 切换 base_url)
│   │   └── models.py                  # pydantic: ModelProfile(yolo/balanced/premium)
│   ├── prompts/
│   │   ├── loader.py                  # frontmatter + jinja2 渲染
│   │   ├── system_zh.md               # 全局 system prompt
│   │   └── parts/                     # 可复用片段(风格/约束/示例)
│   ├── tools/                         # function calling 实现
│   │   ├── schemas.py                 # tool schema 定义
│   │   └── executor.py                # tool_runner 包装
│   ├── knowledge/                     # 内置领域知识库(随包分发)
│   │   ├── terminology.md
│   │   └── personas/
│   ├── storage/                       # 本地文件库 CRUD
│   │   ├── project.py                 # project.json 读写
│   │   ├── iteration.py
│   │   └── paths.py                   # ~/.demostory/ 路径解析
│   ├── render/
│   │   ├── markdown.py                # rich Markdown 渲染
│   │   └── tables.py                  # 竞品对比表
│   └── ui/
│       └── console.py                 # rich.console 单例 + 主题
└── tests/
    ├── test_prompts.py
    ├── test_storage.py
    └── fixtures/projects/
```

**`pyproject.toml` 关键依赖:**
```toml
[project]
requires-python = ">=3.10"
dependencies = [
    "anthropic>=0.116.0",
    "click>=8.4.2",
    "rich>=15.0.0",
    "prompt-toolkit>=3.0.52",
    "jinja2>=3.1.6",
    "python-frontmatter>=1.3.0",
    "pydantic>=2.13.4",
    "python-dotenv>=1.2.2",
    "httpx>=0.28.1",
]
```

---

## Sources (verified 2026-07-13)

- [anthropic 0.116.0 (PyPI, 2026-07-02)](https://pypi.org/project/anthropic/) — tool use, streaming, `claude-opus-4-8` model id per official docs
- [Claude SDK Python (official)](https://platform.claude.com/docs/en/api/sdks/python)
- [Claude Sonnet 4.5 release (2025-09-29)](https://en.wikipedia.org/wiki/Claude_(language_model))
- [Claude Opus 4.5 release (2025-11-24)](https://anthropic.com) — $5/$25 per MTok
- [DeepSeek V4 中文榜单 #1 (SuperCLUE 70.98)](https://so.html5-website.qq.com)
- [click 8.4.2 (PyPI, 2026-06-24)](https://pypi.org/project/click/)
- [typer 0.26.8 (PyPI, 2026-06-26)](https://pypi.org/project/typer/)
- [rich 15.0.0 (PyPI, 2026-04-12)](https://pypi.org/project/rich/)
- [textual 8.2.8 (PyPI, 2026-06-30)](https://pypi.org/project/textual/)
- [prompt-toolkit 3.0.52 (PyPI, 2025-08-27)](https://pypi.org/project/prompt-toolkit/)
- [jinja2 3.1.6 (PyPI, 2025-03-05)](https://pypi.org/project/jinja2/)
- [pydantic 2.13.4 (PyPI, 2026-05-06)](https://pypi.org/project/pydantic/)
- [python-frontmatter 1.3.0 (PyPI, 2026-05-20)](https://pypi.org/project/python-frontmatter/)
- [python-dotenv 1.2.2 (PyPI, 2026-03-01)](https://pypi.org/project/python-dotenv/)
- [httpx 0.28.1 (PyPI, 2024-12-06)](https://pypi.org/project/httpx/)