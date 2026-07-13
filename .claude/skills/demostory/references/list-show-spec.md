# list / show 命令输出规范

Read this BEFORE running list or show.

## list 命令

1. 只执行 `node ${CLAUDE_SKILL_DIR}/scripts/demostory-fs.mjs list`。helper 返回 `{projects, omitted_count, warnings}` JSON，并负责 no-follow 读取、排序和 50 行上限。
2. 如果 `projects` 为空，回复：`(暂无项目。先用 /demostory new 生成)`；如有 `warnings`，随后逐条报告被跳过的 slug 和原因。
3. 对 `projects` 中每行使用 helper 已返回的 `slug`、`demo_name`、`created_at`、`model_version`、`file_count`，不要自行读取文件补充字段。
4. 保持 helper 返回的顺序（已按 `created_at` 降序排列）。
5. 使用以下 Markdown 表格输出：

   `| slug | demo_name | created_at | model_version | 文件数 |`

6. 如果 `omitted_count > 0`，在表格后追加：`... 还有 N 个项目，请使用 show 命令逐个查看`。
7. helper 非零退出时报告其错误；不得回退到直接文件访问。

## show <slug> 命令

1. 从参数中取得 slug；它必须只包含 Unicode 字母、Unicode 数字、`_` 和 `-`，否则拒绝并回复：`(slug 无效)`。
2. 只执行 `node ${CLAUDE_SKILL_DIR}/scripts/demostory-fs.mjs show --slug <slug>`；严格字符集保证 `<slug>` 不含 shell 元字符，helper 仍会再次验证。
3. helper 退出码 4 时回复：`(未找到项目 <slug>。用 /demostory list 查看已有项目)`。
4. helper 退出码 0 时原样显示 stdout，包括 frontmatter 和正文，不得改写、概括或补全。
5. helper 在 stderr 返回 `omitted_lines=N` 时，在已显示内容后追加：`... (省略 N 行)`。
6. 其他非零退出表示输入、平台或路径安全错误；报告错误并停止，不得尝试备用访问方式。

## 安全护栏

- list 和 show 始终只读；故事库只允许 bundled helper 访问。
- helper 失败时必须报告失败，**不得回退**到直接 Read、Glob、Write 或其他 Bash 命令。
- 不得把未通过严格字符集验证的 slug 插入 helper 命令。
- 不得使用用户提供的绝对路径，也不得绕过 helper 的 symlink/no-follow 检查。
