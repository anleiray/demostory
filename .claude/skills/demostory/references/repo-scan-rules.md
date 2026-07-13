# DemoStory 仓库扫描规则

Read this BEFORE running any Glob/Grep against the user repo。开始扫描用户仓库前，必须先读取并逐条遵循本文件；不得临时扩大文件类型、扫描范围或上下文上限。

## 1. 文件白名单

只把以下文件作为候选：

- 源码与文档：`*.py`、`*.cpp`、`*.h`、`*.hpp`、`*.md`、`*.yaml`、`*.yml`、`*.toml`
- 固定名称配置：`package.json`、`CMakeLists.txt`
- 文本配置：`requirements.txt`、`pyproject.toml` 以及其他 `*.txt` 配置文件

白名单以外的文件一律不扫描。

## 2. 排除目录

候选文件路径只要位于下列任一目录中，就必须排除：

- `.git/`
- `node_modules/`
- `__pycache__/`
- `.venv/`
- `venv/`
- `dist/`
- `build/`
- `.planning/`
- `.demostory/`
- `.pytest_cache/`

路径匹配时，目录名 `__pycache__` 也必须视为排除项，即使路径末尾没有 `/`。

## 3. 技术关键词

对候选文件使用以下中英文关键词做 Grep：

`ROS`、`ros2`、`机械臂`、`抓取`、`力控`、`双机械臂`、`灵巧手`、`感知`、`夹爪`、`MoveIt`、`grasp`、`manipulation`、`perception`

命中计数按单个文件统计，并记录该文件实际命中的去重关键词集合。

## 4. 排序与上下文上限

- 按 Grep 命中数从高到低排序。
- 命中数相同时，按文件行数从少到多排序。
- Max 5 source files：最多选取 5 个源码或文档文件。
- Max 2 config files：配置文件最多另选 2 个。
- 超过上限的文件不得进入 prompt 上下文。

## 5. 扫描结果格式

扫描阶段只返回对象列表，不返回原始文件全文。每个对象必须使用以下字段：

`{path, hits, matched_keywords, snippet_excerpt}`

其中 `snippet_excerpt` 只保留足以说明命中语境的短片段。完成排序后，Claude 才能对入选文件单独使用 Read，并且每个文件最多读取前 100 行。
