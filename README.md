# DemoStory

DemoStory 是面向具身智能技术团队的 Claude Code skill。它从当前代码仓库提取真实技术细节，把已完成的 demo 整理成可直接汇报的中文故事。目标很简单：让领导或客户听过一次就记住。

## 安装

### 选项 A：全局安装（推荐）

在 DemoStory 源码仓库根目录执行：

```bash
bash scripts/install-demostory-skill.sh
```

安装完成后重启 Claude Code。skill 会复制到 `~/.claude/skills/demostory/`，因此不限于 DemoStory 源码仓库，在任意仓库中都可使用。重复执行时，安装器会在覆盖前询问。

覆盖安装采用事务式流程：安装器先在 `~/.claude/skills/` 下暂存并校验完整 skill（入口、两份 reference 和 bundled helper），再把旧版本重命名为备份并原子替换；替换失败会自动恢复旧版本。覆盖提示默认为 No，并显示精确目标路径。

### 选项 B：项目本地安装

在 **DemoStory 源码仓库根目录**执行下面两条命令；`/path/to/target-repo` 必须替换成要安装 skill 的目标仓库绝对路径：

```bash
mkdir -p /path/to/target-repo/.claude/skills
cp -R .claude/skills/demostory /path/to/target-repo/.claude/skills/
```

本仓库已包含项目本地 skill，无需再复制。项目本地方式适合测试 skill 修改或覆盖全局版本。完成复制后，应在**目标仓库根目录**启动或重启 Claude Code。入口文件见 [SKILL.md](.claude/skills/demostory/SKILL.md)。

## 命令

### `/demostory new <描述>`

结合用户描述与当前仓库扫描结果生成故事，并写入 `.demostory/projects/<slug>/story.md`。

### `/demostory list`

列出当前仓库中的所有 DemoStory 项目及 frontmatter 摘要。

### `/demostory show <slug>`

原样显示指定项目的 `story.md`。可先用 `list` 确认 slug。

## 工作原理

DemoStory 运行在 Claude Code 中，复用宿主当前选择的模型（例如 Opus 4.8 或 Sonnet 4.5），不需要独立 API key。它用 Read、Grep 和 Glob 在白名单扩展名内扫描当前仓库，排除 `.git/`、`node_modules/` 等噪声目录，再生成“一句话定位、故事弧、情感钩子”三段中文 Markdown。

故事的 write/list/show 不直接使用通用文件写入能力，而是统一调用 skill 自带的 Node helper：`${CLAUDE_SKILL_DIR}/scripts/demostory-fs.mjs`。运行环境必须提供 Node.js，skill frontmatter 也必须保留 helper-scoped 权限 `Bash(node ${CLAUDE_SKILL_DIR}/scripts/demostory-fs.mjs:*)`；不要扩大为通用 Bash。helper 负责 no-follow 路径检查、YAML 序列化和原子写入，结果保存到当前仓库的 `.demostory/projects/<slug>/story.md`。

## frontmatter Schema

```yaml
---
demo_name: "双机械臂协同叠衣服"
created_at: "2026-07-13T09:00:00Z"
model_version: "claude-opus-4-8"
source_files:
  - path: "src/foo.py"
    hits: 7
---
```

`source_files` 只记录入选文件路径和关键词命中数，不保存源码片段。

仓库中的 [`tests/fixtures/story-offline.md`](tests/fixtures/story-offline.md) 只是离线 schema fixture，使用 `model_version: "offline-fixture"`。它不是一次真实 Claude Code 生成记录，不能证明宿主模型身份，也不能替代 `/demostory new/list/show` 端到端 UAT。

## 已知限制

- v1 仅生成中文，英文版延后。
- 单次扫描最多读取 5 个源文件加 2 个配置文件，以控制 token 预算。
- 输入过简时，输出顶部会标记 `## ⚠ 信息不足提示`并列出假设。
- 主要支持 macOS 和 Linux，Windows 尚未完整兼容。
- 不生成 `.pptx`、不剪辑视频，也不联网爬取竞品信息。

## 路线图

- Phase 1：skill 骨架、仓库扫描与 story 生成。
- Phase 2：领域知识库与 PPT 大纲、竞品、领导 Q&A、客户 Q&A 四类输出。
- Phase 3：项目库迭代、多版本保存与对比。

## 故障排查

- 提示“未找到项目”：先运行 `/demostory list` 检查 slug，再执行 `show`。
- 提示“repo too large”：缩小当前仓库，或编辑实际安装版本中的 `references/repo-scan-rules.md`，把大型目录加入“排除目录”后重试。
  固定扫描规则不会读取 `.gitignore`。
- Skill 没有触发：更新到支持 skills 的 Claude Code 版本并重启；确认 `.claude/skills/demostory/SKILL.md` 存在，且 frontmatter 是有效 YAML。
