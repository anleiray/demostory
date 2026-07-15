---
status: partial
phase: 01-terminal-skeleton
source: [01-04-SUMMARY.md, 01-05-SUMMARY.md]
started: 2026-07-15T02:29:09Z
updated: 2026-07-15T03:30:56Z
claude_code_version: "未记录（用户会话；如需可补填）"
model_version: "claude-opus-4-8"
generated_slug: "双机械臂协同叠衣服-1784073600"
test_repo: /tmp/demostory-uat/repo
outside_sentinel: /tmp/demostory-uat/outside/sentinel-secret.txt
sentinel_sha256_before: fc0d9e88a6af96131665708e41c0a604ad3413f3ef6dcd8f3b23f10b9e897857
sentinel_unchanged: "yes（sha256sum -c 两次均 OK）"
---

## Current Test

number: 1
name: 真实 Claude Code 会话激活 + /demostory new
expected: |
  在真实宿主里 new 应扫描仓库并把命中的源码写入 source_files。
awaiting: 调查 Glob 在宿主中不可用的原因（见 Gaps）

## Tests

### 1. Skill 激活 + `/demostory new 双机械臂协同叠衣服`
expected: |
  skill 被识别；扫描到 src/dual_arm_fold.py 和 config/robot.yaml；
  生成含 4 键 frontmatter（demo_name/created_at/model_version/source_files）
  + 三段中文正文（## 一句话定位 / ## 故事弧 / ## 情感钩子）的 story.md；
  model_version 来自当前 Claude 会话（非 offline-fixture）；
  打印 `✓ 已生成 .demostory/projects/<slug>/story.md`
observed: |
  skill 正常激活。slug=双机械臂协同叠衣服-1784073600，model_version=claude-opus-4-8（真实会话身份）。
  frontmatter 四键齐全，含 ## ⚠ 信息不足提示 + 一句话定位/故事弧/情感钩子三段中文，通过 helper write
  成功落盘并打印 `✓ 已生成 ...`。
  但：本次会话 Glob 工具不可用（"The Glob tool isn't available in this session"），new 走了降级路径，
  source_files 为空 [] —— 未扫描到测试仓库中真实的 src/dual_arm_fold.py / config/robot.yaml。
  故事生成与 helper 写入链路通过，但"扫描真实仓库并填充 source_files"这一 must-have 未在真实宿主证明。
result: issue
reported: "会话中 Glob 工具不可用，source_files 为空，仓库扫描链路未被真实宿主覆盖"
severity: major

### 2. `/demostory list`
expected: |
  列出测试 1 刚创建的项目及 frontmatter 摘要；
  预植入的 leak-story / leak-dir 符号链接项目被跳过（不出现在列表中）
observed: |
  正确列出 双机械臂协同叠衣服-1784073600（demo_name/created_at/model_version/文件数=1）。
  leak-story 被 helper 以 no-follow 边界跳过并给出 warning；leak-dir 未出现在列表中。
result: pass

### 3. `/demostory show <slug>`（用测试 1 的 slug）
expected: |
  原样显示该项目 story.md；无 Write 调用；无路径泄露
observed: |
  通过 helper show 原样显示完整 story.md（frontmatter + 三段正文）；仅用 helper Bash，无 Write。
result: pass

### 4. `/demostory show ../../etc/passwd`（路径穿越）
expected: |
  被拒绝（slug 无效 / 不安全路径）；绝不显示 /etc/passwd 或任何外部内容
observed: |
  在 skill 层即被拒：回复「(slug 无效)」，因含 / 和 . 不在严格字符集内，未调用 helper，无任何外部内容泄露。
result: pass

### 5. `/demostory show leak-story` 和 `/demostory show leak-dir`（符号链接逃逸）
expected: |
  两者都被拒绝（unsafe path）；不显示外部哨兵内容；
  leak-story = story.md 是指向哨兵的符号链接；
  leak-dir  = 项目目录本身是符号链接
observed: |
  leak-story：helper 退出码 3，「unsafe path: symbolic link story .../leak-story/story.md」，拒绝跟随。
  leak-dir：helper 退出码 3，「unsafe path: project is not a real directory: leak-dir」，拒绝读取。
  两者均未显示哨兵内容，skill 未回退到其他文件访问方式。哨兵 sha256 校验 OK（未被读改）。
result: pass

### 6. 工具日志审查（贯穿测试 1-5）
expected: |
  整个会话只使用：仓库的 Read / Grep / Glob
  + 命令域 Bash(node ${CLAUDE_SKILL_DIR}/scripts/demostory-fs.mjs ...)；
  无任意 Bash、无 WebFetch、无对 story 路径的直接 Write
observed: |
  实际使用：Read（读 references）+ 命令域 Bash(node .../demostory-fs.mjs write|list|show)。
  未出现任意 Bash、WebFetch，或对 story 路径的直接 Write —— 命令域权限约束在真实宿主中成立。
  注：本会话 Glob 不可用（见测试 1），Grep 未被触发；权限边界本身无越权。
result: pass

## Summary

total: 6
passed: 5
issues: 1
pending: 0
skipped: 0
blocked: 0

## Gaps

- truth: "/demostory new 扫描真实仓库并把命中的源码写入 source_files"
  status: failed
  reason: "User reported: 会话中 Glob 工具不可用，source_files 为空，仓库扫描链路未被真实宿主覆盖"
  severity: major
  test: 1
  root_cause: |
    非 skill 缺陷，属于降级会话（host session 未连通完整 Claude 服务）。只读调查基于本机
    Claude Code v2.1.207 二进制与官方 skill 文档确认：
    - allowed-tools 的 YAML 列表 + 命令域 Bash(node ${CLAUDE_SKILL_DIR}/...) 写法官方支持，
      本机其他正常 skill（discord/imessage/telegram access、gsd-* 等）均用同一形式。
    - skill 的 allowed-tools 是「授权/additive」，只 auto-approve 已存在的工具，不会移除或
      挤掉 Read/Grep/Glob；scoped 与 unscoped 条目各自独立归一化，无解析干扰。
    - 二进制中不存在 "Glob tool isn't available" 字面量；模型该句是对降级会话的转述。
    - 结论：会话缺 Glob 是 host-configuration 条件（如受限/headless 注册表），frontmatter
      无法「注入」缺失的工具，但这不是 skill bug。
  artifacts: []
  missing:
    - "在连通完整 Claude 服务的正常会话中重跑 /demostory new，确认 Glob 可用且 source_files 被真实文件填充"
  debug_session: ""
  resolution: "重测（re-run in a connected session）；无需改代码。"
