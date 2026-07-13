#!/usr/bin/env bash
# DemoStory Claude Code skill 全局安装器。
# 用法、项目本地安装方式与已知限制请见仓库根目录 README.md。

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SOURCE="$SCRIPT_DIR/../.claude/skills/demostory"
DEST_ROOT="$HOME/.claude/skills"
DEST="$DEST_ROOT/demostory"

STAGING_ROOT=""
STAGED_DEST=""
BACKUP_ROOT=""
BACKUP_DEST=""
BACKUP_STARTED=0
DEST_REPLACED=0
INSTALL_COMMITTED=0

validate_skill() {
  skill_dir=$1

  if [ ! -d "$skill_dir" ] || [ -L "$skill_dir" ]; then
    printf '错误：skill 目录不存在、不是目录或是符号链接：%s\n' "$skill_dir" >&2
    return 1
  fi

  for required_file in \
    SKILL.md \
    references/repo-scan-rules.md \
    references/list-show-spec.md \
    scripts/demostory-fs.mjs
  do
    required_path="$skill_dir/$required_file"
    if [ ! -f "$required_path" ] || [ -L "$required_path" ]; then
      printf '错误：缺少普通非符号链接文件：%s\n' "$required_path" >&2
      return 1
    fi
  done
}

cleanup() {
  status=$?
  trap - EXIT HUP INT TERM
  set +e

  if [ "$INSTALL_COMMITTED" -ne 1 ]; then
    if [ "$DEST_REPLACED" -eq 1 ] && [ -e "$DEST" ]; then
      if [ -n "$STAGING_ROOT" ] && [ -d "$STAGING_ROOT" ] && [ ! -L "$DEST" ]; then
        mv "$DEST" "$STAGING_ROOT/failed-demostory"
      else
        printf '错误：无法安全移走未验证的新安装：%s\n' "$DEST" >&2
      fi
    fi

    if [ "$BACKUP_STARTED" -eq 1 ] && [ -d "$BACKUP_DEST" ] && [ ! -L "$BACKUP_DEST" ]; then
      if [ ! -e "$DEST" ] && [ ! -L "$DEST" ]; then
        if mv "$BACKUP_DEST" "$DEST"; then
          BACKUP_STARTED=0
          printf '已回滚：恢复原 DemoStory skill：%s\n' "$DEST" >&2
        else
          printf '错误：自动回滚失败；原安装保留在：%s\n' "$BACKUP_DEST" >&2
        fi
      else
        printf '错误：目标路径被占用；原安装保留在：%s\n' "$BACKUP_DEST" >&2
      fi
    fi
  fi

  if [ -n "$STAGING_ROOT" ] && [ -d "$STAGING_ROOT" ] && [ ! -L "$STAGING_ROOT" ]; then
    rm -rf "$STAGING_ROOT"
  fi
  if [ -n "$BACKUP_ROOT" ] && [ -d "$BACKUP_ROOT" ] && [ ! -L "$BACKUP_ROOT" ] && [ "$BACKUP_STARTED" -eq 0 ]; then
    rm -rf "$BACKUP_ROOT"
  fi

  exit "$status"
}

trap cleanup EXIT HUP INT TERM

# 全局目标固定为 ~/.claude/skills/demostory，不接受外部路径参数。
if [ ! -d "$SOURCE" ] || [ -L "$SOURCE" ]; then
  printf '错误：DemoStory 源目录不存在或是符号链接：%s\n' "$SOURCE" >&2
  exit 1
fi

validate_skill "$SOURCE"

mkdir -p "$DEST_ROOT"
if [ ! -d "$DEST_ROOT" ] || [ -L "$DEST_ROOT" ]; then
  printf '错误：安装根目录不是普通目录或是符号链接：%s\n' "$DEST_ROOT" >&2
  exit 1
fi

if [ -L "$DEST" ]; then
  printf '错误：拒绝覆盖符号链接目标：%s\n' "$DEST" >&2
  exit 1
fi
if [ -e "$DEST" ] && [ ! -d "$DEST" ]; then
  printf '错误：目标已存在但不是目录：%s\n' "$DEST" >&2
  exit 1
fi

if [ -d "$DEST" ]; then
  printf '目标已存在：%s\n确认覆盖？[y/N] ' "$DEST"
  answer=""
  read -r answer || true
  case "$answer" in
    y|Y|yes|YES|Yes)
      ;;
    *)
      printf '已取消：保留现有 DemoStory skill：%s\n' "$DEST"
      exit 0
      ;;
  esac
fi

# 暂存目录与目标位于同一个文件系统；旧安装在新副本完整验证前不会移动。
STAGING_ROOT="$(mktemp -d "$DEST_ROOT/.demostory-install.XXXXXX")"
STAGED_DEST="$STAGING_ROOT/demostory"
cp -R "$SOURCE" "$STAGED_DEST"
validate_skill "$STAGED_DEST"

if [ -d "$DEST" ]; then
  BACKUP_ROOT="$(mktemp -d "$DEST_ROOT/.demostory-backup.XXXXXX")"
  BACKUP_DEST="$BACKUP_ROOT/demostory"
  mv "$DEST" "$BACKUP_DEST"
  BACKUP_STARTED=1
fi

mv "$STAGED_DEST" "$DEST"
DEST_REPLACED=1
validate_skill "$DEST"

# 只有最终安装验证通过后，才丢弃备份与暂存内容。
INSTALL_COMMITTED=1
BACKUP_STARTED=0
if [ -n "$BACKUP_ROOT" ]; then
  rm -rf "$BACKUP_ROOT"
  BACKUP_ROOT=""
fi
rm -rf "$STAGING_ROOT"
STAGING_ROOT=""

printf '安装成功：DemoStory skill 已复制到 %s\n' "$DEST"
