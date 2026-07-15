---
name: demostory
description: "扫描当前代码仓库，提取真实技术细节并生成中文叙事 Markdown。产物包含一句话定位、故事弧和情感钩子，并保存到 .demostory/projects/<slug>/story.md。使用 new 创建项目，使用 list 查看项目，使用 show 读取指定项目。适合把已完成的具身智能 demo 包装成领导或客户能记住的故事。"
allowed-tools:
  - Read
  - Grep
  - Glob
  - "Bash(node ${CLAUDE_SKILL_DIR}/scripts/demostory-fs.mjs:*)"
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
2. 只调用 `node ${CLAUDE_SKILL_DIR}/scripts/demostory-fs.mjs list` 获取 JSON，再严格按规范格式化。
3. helper 失败时报告错误，不得调用其他文件系统工具读取故事库。

## Command: show <slug>

1. Read `.claude/skills/demostory/references/list-show-spec.md` first.
2. Extract slug from `$ARGUMENTS` (everything after `show `, trimmed).
3. 严格验证 slug 只包含 Unicode 字母、Unicode 数字、`_` 和 `-`；不匹配就回复 `(slug 无效)`，不得修补后继续。
4. 只调用 `node ${CLAUDE_SKILL_DIR}/scripts/demostory-fs.mjs show --slug <slug>`，其中 `<slug>` 已通过上一步的严格字符集验证，不包含任何 shell 元字符。
5. Follow the spec's show workflow. helper 失败时不得回退到其他文件系统工具。

## 2. `new <描述>` 工作流

严格按步骤 1—7 执行，不进入自定义 REPL，也不发起固定的追问流程；用户后续消息就是补充信息的渠道。

### 2.1 步骤 1：先读取扫描规则

执行 `Read .claude/skills/demostory/references/repo-scan-rules.md`，逐条遵守。必须在任何 Glob/Grep 之前读取，不得自行修改扩展名白名单、排除目录、关键词或上下文上限。

### 2.2 步骤 2：生成安全 slug

确定性地生成 slug：

1. 取 `<描述>` 的前 20 个 Unicode 字符，不按字节截断。
2. 只保留 Unicode 字母、Unicode 数字、`_` 和 `-`；其他字符一律替换为 `-`，连续 `-` 压成一个。
3. 只把 ASCII 大写字母转为小写，中文保持原样；删除首尾 `-`。
4. 如果清理后为空，使用 `demo`。

最终 slug 必须匹配“Unicode 字母或数字、`_`、`-`”这一严格字符集，因此不能包含 shell 元字符、路径分隔符、`..`、NUL 或控制字符。例如：`双机械臂叠衣服`。不要追加时间戳或其他后缀——若该名称已存在，helper 会自动改用 `<slug>-2`、`<slug>-3` 等下一个可用名称并在返回结果中给出实际 slug，绝不覆盖旧项目。helper 会再次验证并独立执行物理路径边界检查。

### 2.3 步骤 3：扫描仓库

1. 仅在仓库根目录按扫描规则的白名单执行 Glob，并排除规则中列出的目录。
2. 如果过滤前 Glob 返回超过 100 个文件，立即停止扫描并警告：“repo too large，请缩小仓库或调整已安装的 repo-scan-rules.md 排除目录”。固定扫描规则不读取 `.gitignore`。仍可基于用户描述继续生成，但 `source_files` 必须为空，并在信息不足提示中说明未读取仓库上下文。
3. 对候选文件按规则中的中英文关键词执行 Grep，按每个文件的命中数排序；命中数相同的文件优先选择行数较少者。
4. 最多选择 Top 5 源码或文档文件，再选择 Top 2 配置文件。
5. 对每个入选文件使用 Read，最多读取前 100 行。扫描阶段只保留 `{path, hits, matched_keywords, snippet_excerpt}`，不要把原始全文加入结果。

### 2.4 步骤 4：检查信息充分性

若 `<描述>` 少于 15 个字符、没有动作动词或没有技术名词，视为信息不足。不要拒绝、不要停下来追问；继续生成，并在 frontmatter 后、正文三段之前添加 `## ⚠ 信息不足提示`，逐项列出根据常识或仓库内容补全的动作、技术方案、目标场景等假设。仓库没有可用源码时也按此方式明确标注假设。

### 2.5 步骤 5：创作中文故事

整体风格：像一个工程师当面跟同事口头讲这个 demo，而不是写宣传稿或总结报告。口语、接地气、有话直说。必须引用描述或仓库中发现的技术细节。

1. `## 一句话定位`：只写一句，不超过 30 个中文字符，点明 demo 的独特钩子。像脱口说出来的一句话，别用抽象名词（如「默契」「闭环」「范式」）收尾。
2. `## 故事弧`：三到四个自然段，讲清「本来什么做不了 → 卡在哪 → 这个 demo 怎么解 → 现在能做到什么」。像口头复述，不是起承转合的作文。
3. `## 情感钩子`：给出 3—5 个具体画面、类比或大白话金句，每条能让人脑子里立刻有画面。

必须遵守的写作约束（专治「AI 腔」）：

- 句子长短交错。多用短句，别每句都塞满从句和修饰。
- 每段结尾不要「升华」「点题」「贴标签」。禁止用「演示的落点很清楚……」「这正是……的核心」「做到了……做不到的……」这类自我总结句收尾——让事实和画面自己说话，说完就停。
- 少用对仗和排比。像「松了就收、紧了就让」「一松就收线，一紧就放行」这种整齐对句，全文最多出现一次，别连着堆。
- 破折号补刀（「不是不会，是缺一只手」这类）全文最多用一次。
- 少用抽象名词点题（默契、闭环、范式、协同之美、可复述性……），改成具体动作或具体东西。
- 允许不工整、不对称。四段不必长度相当、结构一致；该短就短。
- 禁止套话：赋能、引领、重塑、打造、助力、闭环、抓手、生态、范式。情感钩子不能是抽象口号。

### 2.6 步骤 6：通过 helper 写入 story.md

构造一个 JSON 对象，键名必须且只能是以下五个：

- `demo_name`：原始描述字符串。
- `created_at`：当前 ISO-8601 时间字符串。
- `model_version`：复制当前 Claude 会话身份中的模型名，例如 `claude-opus-4-8`；仅在无法从会话身份确定时才读取 `CLAUDE.md`，不得猜测供应商或切换模型。
- `source_files`：仅包含最多 7 个 `{path, hits}` 对象；`hits` 是非负整数，没有入选文件时使用 `[]`。
- `body`：如信息不足，先写 `## ⚠ 信息不足提示`；随后严格按“一句话定位 → 故事弧 → 情感钩子”的顺序写正文。

JSON 必须用单引号 heredoc 传给 helper。每次生成一个不可预测的高熵分隔符（示意：`DEMOSTORY_JSON_7F3A9C2E`），先逐行确认该分隔符没有单独出现在 JSON 中，再执行：

```bash
node ${CLAUDE_SKILL_DIR}/scripts/demostory-fs.mjs write --slug <slug> <<'DEMOSTORY_JSON_7F3A9C2E'
{"demo_name":"...","created_at":"...","model_version":"...","source_files":[],"body":"..."}
DEMOSTORY_JSON_7F3A9C2E
```

`<slug>` 只能使用步骤 2.2 已验证的严格字符集值；描述、模型输出、文件路径和 JSON 正文只能出现在单引号 heredoc 内，绝不能插入命令、重定向、命令替换、环境变量赋值或其他可执行 shell 语法。helper 负责类型校验、YAML 双引号转义、原子写入和 no-follow 边界检查。

### 2.7 步骤 7：确认结果

仅当 helper 退出码为 0 后，解析其 stdout 的 JSON，使用其中的 `slug` 和 `path` 字段打印：`✓ 已生成 <path>`（`path` 即 helper 返回值）。helper 返回的 `slug` 可能因重名而带 `-2`/`-3` 后缀，与请求的 slug 不同；一律以 helper 返回的实际值为准，若发生改名，向用户说明「该名称已存在，已保存为 <实际slug>」。随后展示本轮生成的 `## 一句话定位` 小节前 5 行，让用户无需再次读取文件即可看到核心钩子，不要回显其他文件全文。非零退出时报告 helper 的错误，不得声称生成成功。

## 3. 安全护栏

- Bash 只能匹配并调用 `node ${CLAUDE_SKILL_DIR}/scripts/demostory-fs.mjs`；禁止其他 Bash 命令，禁止 WebFetch。
- 永远不要向用户回显完整源码；每个文件最多展示不超过 10 行的摘录。
- 故事库 I/O 全部交给 bundled helper；不得使用 Read、Glob、Write 或任何备用路径直接访问故事文件。
- 若 Glob 在过滤前返回超过 100 个文件，按步骤 2.3 中止扫描并给出固定警告。
- 若 helper 因权限或安全边界失败，报告失败原因，不得绕过检查或扩大权限。
- 复用 Claude Code 自带的读取、写入和模型错误处理，不实现自定义 retry 层。
- 不回退到其他 LLM 服务商；模型和供应商选择由 Claude Code 宿主管理。
