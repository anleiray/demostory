#!/usr/bin/env bash
# DemoStory Claude Code skill 全局安装器。
# 用法、项目本地安装方式与已知限制请见仓库根目录 README.md。

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SOURCE="$SCRIPT_DIR/../.claude/skills/demostory"
DEST_ROOT="$HOME/.claude/skills"
DEST="$DEST_ROOT/demostory"

# 全局目标固定为 ~/.claude/skills/demostory，不接受外部路径参数。
if [ ! -d "$SOURCE" ] || [ -L "$SOURCE" ]; then
  printf '错误：DemoStory 源目录不存在或是符号链接：%s\n' "$SOURCE" >&2
  exit 1
fi

mkdir -p "$DEST_ROOT"

if [ -e "$DEST" ] || [ -L "$DEST" ]; then
  printf 'Target exists. Overwrite? [y/N] '
  answer=""
  read -r answer || true
  case "$answer" in
    y|Y|yes|YES|Yes)
      rm -rf "$DEST"
      ;;
    *)
      printf '已取消：保留现有 DemoStory skill。\n'
      exit 0
      ;;
  esac
fi

cp -r "$SOURCE" "$DEST"

if test -f "$DEST/SKILL.md"; then
  printf '安装成功：DemoStory skill 已复制到 %s\n' "$DEST"
else
  printf '错误：安装后未找到 %s/SKILL.md\n' "$DEST" >&2
  exit 1
fi
