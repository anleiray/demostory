---
name: demostory
description: "扫描当前代码仓库，提取真实技术细节并生成中文叙事 Markdown。产物包含一句话定位、故事弧和情感钩子，并保存到 .demostory/projects/<slug>/story.md。使用 new 创建项目，使用 list 查看项目，使用 show 读取指定项目。适合把已完成的具身智能 demo 包装成领导或客户能记住的故事。"
allowed-tools: Read Grep Glob Write
---

# DemoStory

读取 `$ARGUMENTS`，按照下面的命令和工作流执行。所有输出默认使用中文。

## 1. 命令解析

把 `$ARGUMENTS` 按空白切分，第一个 token 是命令，其余文本是参数。命令集合严格限定为 `new`、`list`、`show`，不要自行枚举或增加其他子命令。

- 第一个 token 是 `new`：把剩余文本作为 `<描述>`，执行第 2 节完整流程。
- 第一个 token 是 `list`：执行下面的 `Command: list` 工作流。
- 第一个 token 是 `show`：执行下面的 `Command: show <slug>` 工作流。
- 其他 token 或空参数：拒绝并回复“未知命令。可用：`new` / `list` / `show <slug>`”。

## Command: list

1. Read `.claude/skills/demostory/references/list-show-spec.md` for the exact output format.
2. Follow that spec literally.
3. Do NOT call Write - list is read-only.

## Command: show <slug>

1. Read `.claude/skills/demostory/references/list-show-spec.md` first.
2. Extract slug from `$ARGUMENTS` (everything after `show `, trimmed).
3. Sanitize slug: strip `/`, `\`, `..`, NUL, control chars.
4. Follow the spec's show workflow.
5. Do NOT call Write - show is read-only.

## 2. `new <描述>` 工作流

严格按步骤 1—7 执行，不进入自定义 REPL，也不发起固定的追问流程；用户后续消息就是补充信息的渠道。

### 2.1 步骤 1：先读取扫描规则

执行 `Read .claude/skills/demostory/references/repo-scan-rules.md`，逐条遵守。必须在任何 Glob/Grep 之前读取，不得自行修改扩展名白名单、排除目录、关键词或上下文上限。

### 2.2 步骤 2：生成安全 slug

确定性地生成 slug：

1. 取 `<描述>` 的前 20 个 Unicode 字符，不按字节截断。
2. 删除 `/`、`\`、NUL 和所有控制字符；反复删除 `..`，直到结果中不再含 `..`。
3. 只把 ASCII 大写字母转为小写，中文保持原样；把首尾空白删除，并把中间连续空白压成单个 `-`。
4. 如果清理后为空，使用 `demo`。
5. 追加 `-` 和当前 Unix 秒级时间戳。

最终 slug 绝不能包含 `/`、`\`、`..`、NUL 或控制字符，写入路径必须始终位于 `.demostory/projects/` 下。例如：`双机械臂叠衣服-1752355200`。

### 2.3 步骤 3：扫描仓库

1. 仅在仓库根目录按扫描规则的白名单执行 Glob，并排除规则中列出的目录。
2. 如果过滤前 Glob 返回超过 100 个文件，立即停止扫描并警告：“repo too large, 请先 .gitignore 大目录”。仍可基于用户描述继续生成，但 `source_files` 必须为空，并在信息不足提示中说明未读取仓库上下文。
3. 对候选文件按规则中的中英文关键词执行 Grep，按每个文件的命中数排序；命中数相同的文件优先选择行数较少者。
4. 最多选择 Top 5 源码或文档文件，再选择 Top 2 配置文件。
5. 对每个入选文件使用 Read，最多读取前 100 行。扫描阶段只保留 `{path, hits, matched_keywords, snippet_excerpt}`，不要把原始全文加入结果。

### 2.4 步骤 4：检查信息充分性

若 `<描述>` 少于 15 个字符、没有动作动词或没有技术名词，视为信息不足。不要拒绝、不要停下来追问；继续生成，并在 frontmatter 后、正文三段之前添加 `## ⚠ 信息不足提示`，逐项列出根据常识或仓库内容补全的动作、技术方案、目标场景等假设。仓库没有可用源码时也按此方式明确标注假设。

### 2.5 步骤 5：创作中文故事

正文按以下顺序生成，表达自然、具体，必须引用描述或仓库中发现的技术细节：

1. `## 一句话定位`：只写一句，不超过 30 个中文字符，点明 demo 的独特钩子。
2. `## 故事弧`：用四个自然段依次写开头、冲突、转折、落点，形成可直接讲述的叙事骨架。
3. `## 情感钩子`：给出 3—5 个可感知的具体画面、类比或金句。

禁止使用“赋能”“引领”“重塑”“打造”等假大空套话。情感钩子不能只是抽象口号。

### 2.6 步骤 6：写入 story.md

使用 Write 写入 `.demostory/projects/<slug>/story.md`；由 Write 创建缺失的父目录。路径中的 `<slug>` 必须是步骤 2.2 的最终安全结果。

文件从 YAML frontmatter 开始，键名必须且只能是以下四个：

- `demo_name`：双引号包裹的原始描述；把描述中的 `---` 替换为 `——`，并转义双引号和反斜杠，防止 YAML/frontmatter 注入。
- `created_at`：当前 ISO-8601 时间。
- `model_version`：复制当前 Claude 会话身份中的模型名，例如 `claude-opus-4-8`；仅在无法从会话身份确定时才读取 `CLAUDE.md`，不得猜测供应商或切换模型。
- `source_files`：仅写入入选文件的 `{path, hits}` 列表；不得把文件内容或 snippet 写入 frontmatter。没有入选文件时写 `[]`。

frontmatter 结束后，如信息不足，先写 `## ⚠ 信息不足提示`；随后严格按“一句话定位 → 故事弧 → 情感钩子”的顺序写正文。

### 2.7 步骤 7：确认结果

写入成功后打印：`✓ 已生成 .demostory/projects/<slug>/story.md`。随后展示 `## 一句话定位` 小节的前 5 行，让用户无需打开文件即可看到核心钩子，不要回显其他文件全文。

## 3. 安全护栏

- 永远不要使用 Bash 或 WebFetch；仓库发现只使用 Read、Grep、Glob，落盘只使用 Write。
- 永远不要向用户回显完整源码；每个文件最多展示不超过 10 行的摘录。
- 所有产物只能写入当前仓库的 `.demostory/`，不得写入 `~/.demostory/` 或其他目录。
- 若 Glob 在过滤前返回超过 100 个文件，按步骤 2.3 中止扫描并给出固定警告。
- 若 Write 因权限不足失败，报告失败的精确路径，并请用户检查该路径权限。
- 复用 Claude Code 自带的读取、写入和模型错误处理，不实现自定义 retry 层。
- 不回退到其他 LLM 服务商；模型和供应商选择由 Claude Code 宿主管理。
