# list / show 命令输出规范

Read this BEFORE running list or show.

## list 命令

1. 使用 Glob 在 `.demostory/projects/` 下查找所有 `**/story.md`，不得递归到该目录之外。
2. 如果没有找到文件，回复：`(暂无项目。先用 /demostory new 生成)`。
3. 对每个找到的 `story.md`，使用 Read 只读取前 15 行，从 YAML frontmatter 提取 `demo_name`、`created_at`、`model_version`；slug 取项目目录名，文件数取该项目目录中的文件总数。
4. 按 `created_at` 降序排列，最新项目优先。
5. 使用以下 Markdown 表格输出：

   `| slug | demo_name | created_at | model_version | 文件数 |`

6. 表格最多显示 50 行。如果项目超过 50 个，在表格后追加：`... 还有 N 个项目，请使用 show 命令逐个查看`，其中 N 是未显示的项目数。
7. Do NOT call Write。list 是只读命令。

## show <slug> 命令

1. 从参数中取得 slug，并删除 `/`、`\`、所有 `..`、NUL 与控制字符；反复删除 `..`，直到结果中不再包含它。
2. 清理后的 slug 如果为空，拒绝并回复：`(slug 无效)`。
3. 只构造路径 `.demostory/projects/<slug>/story.md`，不得递归或读取 `.demostory/projects/` 之外的路径。
4. 如果文件不存在，回复：`(未找到项目 <slug>。用 /demostory list 查看已有项目)`。
5. 如果文件存在，使用 Read 读取并原样显示，包括 frontmatter 和正文，不得改写、概括或补全。
6. 最多显示 200 行。如果文件超过 200 行，在已显示内容后追加：`... (省略 N 行，完整内容请 Read .demostory/projects/<slug>/story.md)`，其中 N 是被省略的行数。
7. Do NOT call Write。show 是只读命令。

## 安全护栏

- list 和 show 始终只读，never call Write。
- 所有 Glob 和 Read 都必须限制在 `.demostory/projects/` 内，绝不递归到该目录之外。
- slug 必须先清理再拼接路径；若清理后为空，必须回复 `(slug 无效)`。
- 不得使用用户提供的绝对路径，不得跟随 `..` 或路径分隔符逃逸项目目录。
