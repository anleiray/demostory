# DemoStory — Pitfalls Research

> ⚠️ **部分适用 (2026-07-13):** Phase 1 决定 DemoStory 是 Claude Code skill，pitfalls 中 P1/P2/P3/P4/P5 仍然适用（避免假大空、输入过简、模型质量、知识库冷启动、版本膨胀）。P6（终端 ANSI 兼容）不适用，复用 Claude Code 渲染。

## P1. "假大空"输出（最高危）

**症状**: LLM 直接生成"赋能千行百业、引领智能化未来"等套话，无具身智能领域感。

**早期信号**: 输出中频繁出现"赋能/引领/重塑/打造"等空动词。

**预防策略**:
- 强制 prompt 中引用知识库的具体术语（如"双机械臂协同"、"力控抓取"、"ROS2 控制栈"）
- pydantic schema 校验禁止纯套话模板（要求每段含 ≥1 具体技术名词）
- 情感钩子字段要求"具体画面/类比/金句"，抽象表达直接打回

**归属 Phase**: Phase 2（KB 落地时重点防）

## P2. 用户输入过简导致生成失败

**症状**: 用户只输入"做了一个叠衣服 demo"，没有动作细节、技术点、目标场景，生成结果空泛。

**早期信号**: Orchestrator 提取字段时大量 null。

**预防策略**:
- 输入阶段做"最少必填字段"校验（动作类型 + 至少 1 个技术点 + 目标场景）
- 缺失时 REPL 反问补充，而非直接调 LLM
- 字段提取失败时 fallback 到用户原文本，但 prompt 显式标注"信息不足，请基于常识补全但标注哪些是假设"

**归属 Phase**: Phase 1（Orchestrator 输入处理）

## P3. LLM 厂商锁定 / 切换成本

**症状**: 早期选了一家厂商（如全部走 DeepSeek），发现某些场景（领导/客户外发）中文质量不够好，切换困难。

**早期信号**: 单次生成 token 成本波动大、领导版本评分持续低于客户版本。

**预防策略**:
- LLM 客户端从 Day 1 抽象为接口，支持 `--premium` flag 切到 Claude
- 同一份 prompt 在两个 LLM 上做 AB，记录结果
- 默认走 DeepSeek（性价比），仅外发场景走 Claude

**归属 Phase**: Phase 1（LLM 客户端设计时）

## P4. 知识库冷启动空白

**症状**: 项目刚启动时 `knowledge/` 几乎为空，生成质量立刻下降。

**早期信号**: 第一次生成结果与"裸调 LLM"无明显差异。

**预防策略**:
- 内置 v1 起步包：≥30 条具身智能术语 + 2 类客户画像 + 3 个 demo 类型模板
- 知识库文件用 Markdown + frontmatter，新人 onboarding 可读可改
- 每次生成后让用户对"哪些词组对你有用"做轻量反馈，自动沉淀进 KB

**归属 Phase**: Phase 2（KB 起步包是 Phase 2 acceptance criteria）

## P5. 项目库膨胀失控

**症状**: 用户频繁迭代，单个 demo 几个月下来几十个版本，磁盘占用 + 检索变慢。

**早期信号**: 单个项目 iterations 数量 > 20。

**预防策略**:
- 默认保留所有版本（本地存储廉价），但提供 `demostory archive` 压缩旧版
- 列表默认按"最近修改"排序，提供按 demo 类型/版本号筛选
- 大于 50 个版本的项目提示用户考虑归档

**归属 Phase**: Phase 3

## P6. 终端中文 + ANSI 兼容性问题

**症状**: rich 在某些 Windows terminal / 旧 macOS Terminal 下中文对齐错位、流式 markdown 渲染异常。

**早期信号**: 用户截图反馈"中文框线对不上"。

**预防策略**:
- 主目标平台 macOS/Linux 现代 terminal（与目标用户群匹配）
- rich 配置 UTF-8 + 启用 emoji=False（避免色块宽度问题）
- 提供 `--no-color` fallback 给老 terminal
- v1 不承诺 Windows 全兼容，README 注明

**归属 Phase**: Phase 1（CLI 选型时锁定 rich 配置）

---
*Lite-mode derivation, 2026-07-13*