#!/usr/bin/env bash

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ORIGINAL_PATH=${PATH:-/usr/bin:/bin}
REAL_CP="$(command -v cp)"
REAL_MV="$(command -v mv)"
TMP_ROOT="$(mktemp -d "${TMPDIR:-/tmp}/demostory-installer-test.XXXXXX")"
CASE_NUMBER=0
PASS_COUNT=0

cleanup() {
  rm -rf "$TMP_ROOT"
}
trap cleanup EXIT HUP INT TERM

fail() {
  printf 'FAIL: %s\n' "$*" >&2
  exit 1
}

next_case() {
  CASE_NUMBER=$((CASE_NUMBER + 1))
  CASE_ROOT="$TMP_ROOT/case-$CASE_NUMBER"
  SOURCE_COPY="$CASE_ROOT/source"
  FAKE_HOME="$CASE_ROOT/home"
  INSTALLER="$SOURCE_COPY/scripts/install-demostory-skill.sh"
  DEST_ROOT="$FAKE_HOME/.claude/skills"
  DEST="$DEST_ROOT/demostory"

  mkdir -p "$SOURCE_COPY/scripts" "$SOURCE_COPY/.claude/skills" "$FAKE_HOME"
  "$REAL_CP" "$REPO_ROOT/scripts/install-demostory-skill.sh" "$INSTALLER"
  "$REAL_CP" -R "$REPO_ROOT/.claude/skills/demostory" "$SOURCE_COPY/.claude/skills/demostory"
}

begin_case() {
  printf 'CASE %d: %s\n' "$CASE_NUMBER" "$1"
}

pass_case() {
  PASS_COUNT=$((PASS_COUNT + 1))
  printf 'PASS %d\n' "$CASE_NUMBER"
}

run_installer() {
  input=$1
  shift
  printf '%b' "$input" | env HOME="$FAKE_HOME" PATH="$ORIGINAL_PATH" "$@" bash "$INSTALLER"
}

expect_failure() {
  input=$1
  shift
  set +e
  printf '%b' "$input" | env HOME="$FAKE_HOME" PATH="$ORIGINAL_PATH" "$@" bash "$INSTALLER" >"$CASE_ROOT/output.log" 2>&1
  status=$?
  set -e
  [ "$status" -ne 0 ] || fail "expected installer failure"
}

write_old_install() {
  mkdir -p "$DEST"
  printf 'old-install: preserve exactly\n' > "$DEST/old-install"
  SENTINEL_CHECKSUM="$(cksum < "$DEST/old-install")"
}

assert_old_install_unchanged() {
  [ -f "$DEST/old-install" ] || fail "old-install sentinel is missing"
  [ "$(cat "$DEST/old-install")" = 'old-install: preserve exactly' ] || fail "old-install content changed"
  [ "$(cksum < "$DEST/old-install")" = "$SENTINEL_CHECKSUM" ] || fail "old-install checksum changed"
}

assert_no_leaks() {
  for leaked in \
    "$DEST_ROOT"/.demostory-install.* \
    "$DEST_ROOT"/.demostory-backup.*
  do
    if [ -e "$leaked" ] || [ -L "$leaked" ]; then
      fail "temporary installer path leaked: $leaked"
    fi
  done
}

assert_complete_install() {
  for required_file in \
    SKILL.md \
    references/repo-scan-rules.md \
    references/list-show-spec.md \
    scripts/demostory-fs.mjs
  do
    [ -f "$DEST/$required_file" ] || fail "missing installed artifact: $required_file"
    [ ! -L "$DEST/$required_file" ] || fail "installed artifact is a symlink: $required_file"
  done
}

next_case
begin_case 'initial installation installs all required artifacts'
run_installer '' >"$CASE_ROOT/output.log" 2>&1
assert_complete_install
assert_no_leaks
pass_case

next_case
begin_case 'default decline preserves the existing installation'
write_old_install
run_installer '' >"$CASE_ROOT/output.log" 2>&1
assert_old_install_unchanged
assert_no_leaks
pass_case

next_case
begin_case 'confirmed overwrite atomically replaces the old installation'
write_old_install
run_installer 'y\n' >"$CASE_ROOT/output.log" 2>&1
assert_complete_install
[ ! -e "$DEST/old-install" ] || fail "confirmed overwrite retained old sentinel"
assert_no_leaks
pass_case

next_case
begin_case 'symlinked source is rejected without changing the old installation'
write_old_install
SOURCE_TARGET="$CASE_ROOT/source-target"
"$REAL_MV" "$SOURCE_COPY/.claude/skills/demostory" "$SOURCE_TARGET"
ln -s "$SOURCE_TARGET" "$SOURCE_COPY/.claude/skills/demostory"
expect_failure 'y\n'
assert_old_install_unchanged
assert_no_leaks
pass_case

next_case
begin_case 'symlinked destination is rejected without changing its outside sentinel'
OUTSIDE_DEST="$CASE_ROOT/outside-destination"
mkdir -p "$DEST_ROOT" "$OUTSIDE_DEST"
printf 'old-install: preserve exactly\n' > "$OUTSIDE_DEST/old-install"
SENTINEL_CHECKSUM="$(cksum < "$OUTSIDE_DEST/old-install")"
ln -s "$OUTSIDE_DEST" "$DEST"
expect_failure 'y\n'
[ "$(cat "$OUTSIDE_DEST/old-install")" = 'old-install: preserve exactly' ] || fail "outside sentinel content changed"
[ "$(cksum < "$OUTSIDE_DEST/old-install")" = "$SENTINEL_CHECKSUM" ] || fail "outside sentinel checksum changed"
assert_no_leaks
pass_case

next_case
begin_case 'staged copy failure preserves the old installation and cleans staging'
write_old_install
SHIM_DIR="$CASE_ROOT/shim"
mkdir -p "$SHIM_DIR"
printf '%s\n' '#!/usr/bin/env bash' 'exit 71' > "$SHIM_DIR/cp"
chmod +x "$SHIM_DIR/cp"
expect_failure 'y\n' PATH="$SHIM_DIR:$ORIGINAL_PATH"
assert_old_install_unchanged
assert_no_leaks
pass_case

next_case
begin_case 'staged validation failure preserves the old installation and cleans staging'
write_old_install
SHIM_DIR="$CASE_ROOT/shim"
mkdir -p "$SHIM_DIR"
printf '%s\n' \
  '#!/usr/bin/env bash' \
  'set -e' \
  '"$DEMOSTORY_REAL_CP" "$@"' \
  'destination=""' \
  'for argument in "$@"; do destination=$argument; done' \
  'rm -f "$destination/references/list-show-spec.md"' > "$SHIM_DIR/cp"
chmod +x "$SHIM_DIR/cp"
expect_failure 'y\n' PATH="$SHIM_DIR:$ORIGINAL_PATH" DEMOSTORY_REAL_CP="$REAL_CP"
assert_old_install_unchanged
assert_no_leaks
pass_case

next_case
begin_case 'replacement failure restores the backup and cleans all temporary paths'
write_old_install
SHIM_DIR="$CASE_ROOT/shim"
MV_COUNT_FILE="$CASE_ROOT/mv-count"
mkdir -p "$SHIM_DIR"
printf '%s\n' \
  '#!/usr/bin/env bash' \
  'set -e' \
  'count=0' \
  'if [ -f "$DEMOSTORY_MV_COUNT" ]; then count=$(cat "$DEMOSTORY_MV_COUNT"); fi' \
  'count=$((count + 1))' \
  'printf "%s\n" "$count" > "$DEMOSTORY_MV_COUNT"' \
  'if [ "$count" -eq 2 ]; then exit 73; fi' \
  'exec "$DEMOSTORY_REAL_MV" "$@"' > "$SHIM_DIR/mv"
chmod +x "$SHIM_DIR/mv"
expect_failure 'y\n' \
  PATH="$SHIM_DIR:$ORIGINAL_PATH" \
  DEMOSTORY_REAL_MV="$REAL_MV" \
  DEMOSTORY_MV_COUNT="$MV_COUNT_FILE"
assert_old_install_unchanged
assert_no_leaks
pass_case

printf 'RESULT: %d named installer cases passed\n' "$PASS_COUNT"
[ "$PASS_COUNT" -ge 8 ] || fail "fewer than eight installer cases passed"
