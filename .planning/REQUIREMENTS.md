# DemoStory — v1 Requirements

## v1 Requirements

### 对话输入 (INPUT)
- [x] **INPUT-01**: 用户能通过终端对话框输入 demo 描述（自由文本 + 关键字段）
- [ ] **INPUT-02**: 用户能粘贴 demo 视频链接或文档链接作为补充材料
- [x] **INPUT-03**: 系统能基于历史项目复用/迭代，而非每次从零开始

### 故事生成 (STORY)
- [x] **STORY-01**: 系统产出"一句话定位"（提给领导/客户的第一句话）
- [x] **STORY-02**: 系统产出故事弧（开头-冲突-转折-落点，叙事骨架）
- [x] **STORY-03**: 系统标注情感钩子（让观众记住的具体画面/类比/金句）
- [x] **STORY-04**: 叙事文档支持中文表达自然、避免"假大空"

### PPT/路演大纲 (DECK)
- [ ] **DECK-01**: 系统产出每页标题、重点内容、推荐配图/视频点
- [ ] **DECK-02**: 大纲可直接由人工导入 Keynote/PPT 工具二次排版
- [ ] **DECK-03**: 支持按受众生成不同版本（对领导 vs 对客户）

### 竞品对比 (COMPETE)
- [ ] **COMPETE-01**: 系统拉取近期同类 demo 信息（联网搜索/知识库）
- [ ] **COMPETE-02**: 系统产出对比表（别人怎么做 / 我们怎么做差异化）
- [ ] **COMPETE-03**: 给出差异化建议的可执行表述，不是空泛口号

### Q&A 预演 (QA)
- [ ] **QA-01**: 系统模拟领导视角的尖锐提问（资源/ROI/可行性）
- [ ] **QA-02**: 系统模拟客户视角的尖锐提问（成本/落地/对比）
- [ ] **QA-03**: 对每个尖锐问题给出建议回答要点（不是机翻稿）

### 项目库与迭代 (LIBRARY)
- [x] **LIB-01**: 生成的 4 类文档自动保存为本地 Markdown + frontmatter 元数据
- [ ] **LIB-02**: 支持查看历史项目、对比不同版本
- [ ] **LIB-03**: 支持基于历史版本微调重新生成（保留原输入 + 标注改动点）

### 领域知识库与模板库 (KB)
- [ ] **KB-01**: 内置具身智能领域术语库（动作类型、技术栈、客户关注点）
- [ ] **KB-02**: 内置 demo 故事模板库（按 demo 类型映射叙事骨架）
- [ ] **KB-03**: 知识库可由用户扩展（添加自有术语/客户画像）

## v2 Requirements (deferred)

- 自动生成 .pptx 文件（v1 仅 Markdown 大纲）
- 多语言实时翻译（v1 中文 only）
- 自动剪辑/合成 demo 视频
- 接入企业内部项目库（Git/Notion/飞书）
- 客户跟进 CRM
- 真实联网竞品爬虫（v1 用知识库 + 人工补充链接）

## Out of Scope

- **不重做 demo**：硬约束，产品的全部价值在叙事包装而非技术工作
- **不替代表演者**：系统辅助，人工最终呈现
- **不做 Web UI**：v1 严格终端 Agent 形态
- **不调用本地模型**：本地模型质量不足以做"故事性"内容

## Traceability

| REQ-ID | Phase | 备注 |
|---|---|---|
| INPUT-01 | Phase 1 | REPL 基础 |
| INPUT-02 | Phase 2 | 链接处理 |
| INPUT-03 | Phase 1 (基础) + Phase 3 (强化) | 历史项目复用 |
| STORY-01 | Phase 1 | 一句话定位 |
| STORY-02 | Phase 1 | 故事弧 |
| STORY-03 | Phase 1 | 情感钩子 |
| STORY-04 | Phase 1 (基础) + Phase 2 (强化) | 中文自然度 + 领域感 |
| DECK-01 | Phase 2 | PPT 大纲核心 |
| DECK-02 | Phase 2 | Markdown 格式 |
| DECK-03 | Phase 2 | 受众切换 |
| COMPETE-01 | Phase 2 | 竞品扫描 |
| COMPETE-02 | Phase 2 | 对比表 |
| COMPETE-03 | Phase 2 | 可执行建议 |
| QA-01 | Phase 2 | 领导视角 |
| QA-02 | Phase 2 | 客户视角 |
| QA-03 | Phase 2 | 回答要点 |
| LIB-01 | Phase 1 | 基础持久化 |
| LIB-02 | Phase 3 | 项目查看 |
| LIB-03 | Phase 3 | 迭代重生成 |
| KB-01 | Phase 2 | 术语库 |
| KB-02 | Phase 2 | 模板库 |
| KB-03 | Phase 2 | 可扩展 |

**覆盖率**: 23/23 v1 需求映射完成（KB-04 误标删除，修正：仅 22 条 v1 req + KB-03 = 23/23）

---
*Last updated: 2026-07-13 after lite-mode requirements derivation*