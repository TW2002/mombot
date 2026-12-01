#!/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
RELEASE_ROOT="${MOMBOT_RELEASE_ROOT:-$ROOT/Release}"
RELEASE_TREE="$RELEASE_ROOT/mombot"
LIVE_ROOT="${MOMBOT_LIVE_ROOT:-/Users/mosleym/twx/scripts/mombot}"
LIVE_HELP="$LIVE_ROOT/help"
LIVE_INCLUDE="$LIVE_ROOT/include"
RELEASE_HELP="$RELEASE_TREE/help"
RELEASE_INCLUDE="$RELEASE_TREE/include"
SOURCE="$ROOT/source"
HELP_GENERATOR="${MOMBOT_HELP_GENERATOR:-/Users/mosleym/.codex/skills/twx-mombot/scripts/mombot-generate-help}"
SOURCE_ALIASES="$ROOT/source/aliases.cfg"
SOURCE_MOMBOT_CFG="$ROOT/source/mombot.cfg"
SOURCE_MOMBOT_CTS="$ROOT/source/mombot.cts"
SOURCE_INCLUDE="$ROOT/source/include"
WIKI_HTML="$ROOT/mombot-scripting-wiki/Mombot_Scripting.html"
SCRIPTING_WIKI_BUILDER="${MOMBOT_SCRIPTING_WIKI_BUILDER:-/Users/mosleym/.codex/skills/twx-mombot/scripts/mombot-build-scripting-wiki}"
INCLUDE_WIKI_DIR="$ROOT/momwiki-includes"
INCLUDE_WIKI_GENERATOR="$INCLUDE_WIKI_DIR/scripts/build_include_wiki.py"
INCLUDE_WIKI_HTML="$INCLUDE_WIKI_DIR/output/mombot-include-reference.html"
LIVE_SCRIPTING_WIKI="$LIVE_ROOT/Mombot_Scripting.html"
LIVE_INCLUDE_WIKI="$LIVE_ROOT/Mombot_Reference.html"
ZIP_PATH="$RELEASE_ROOT/mombot.zip"
HELP_SOURCE="$(mktemp -d "${TMPDIR:-/tmp}/mombot-help-source.XXXXXX")"
GENERATED_HELP="$(mktemp -d "${TMPDIR:-/tmp}/mombot-help.XXXXXX")"

cleanup() {
  rm -rf "$HELP_SOURCE" "$GENERATED_HELP"
}
trap cleanup EXIT

if [[ ! -d "$RELEASE_TREE" ]]; then
  echo "Release tree not found: $RELEASE_TREE" >&2
  exit 1
fi

if [[ ! -f "$SOURCE_ALIASES" ]]; then
  echo "Source aliases file not found: $SOURCE_ALIASES" >&2
  exit 1
fi

if [[ ! -f "$SOURCE_MOMBOT_CFG" ]]; then
  echo "Source mombot config file not found: $SOURCE_MOMBOT_CFG" >&2
  exit 1
fi

if [[ ! -f "$SOURCE_MOMBOT_CTS" ]]; then
  echo "Source mombot compiled script not found: $SOURCE_MOMBOT_CTS" >&2
  exit 1
fi

if [[ ! -d "$SOURCE_INCLUDE" ]]; then
  echo "Source include tree not found: $SOURCE_INCLUDE" >&2
  exit 1
fi

if [[ ! -x "$SCRIPTING_WIKI_BUILDER" ]]; then
  echo "Mombot scripting wiki builder not found or not executable: $SCRIPTING_WIKI_BUILDER" >&2
  exit 1
fi

if [[ ! -f "$INCLUDE_WIKI_GENERATOR" ]]; then
  echo "Mombot include reference generator not found: $INCLUDE_WIKI_GENERATOR" >&2
  exit 1
fi

if ! command -v python3 >/dev/null 2>&1; then
  echo "python3 is required to build the Mombot include reference" >&2
  exit 1
fi

if ! command -v tiddlywiki >/dev/null 2>&1; then
  echo "tiddlywiki is required to build Mombot wiki references" >&2
  exit 1
fi

if [[ ! -x "$HELP_GENERATOR" ]]; then
  echo "Mombot help generator not found or not executable: $HELP_GENERATOR" >&2
  exit 1
fi

if ! command -v rsync >/dev/null 2>&1; then
  echo "rsync is required to refresh release help files" >&2
  exit 1
fi

if ! command -v zip >/dev/null 2>&1; then
  echo "zip is required to create mombot.zip" >&2
  exit 1
fi

# Reserve one update number per publish attempt, never per compile or Git remote.
# Failed attempts keep their reserved number so it cannot identify two payloads.
python3 "$ROOT/version.py" --check
COMPILER="${TWXC_PATH:-$(command -v twxc || true)}"
if [[ ! -x "$COMPILER" ]]; then
  echo "Compiler not found or not executable: $COMPILER" >&2
  exit 1
fi
if [[ "${MOMBOT_REUSE_VERSION:-0}" != 1 ]]; then
  python3 "$ROOT/version.py" --bump
fi
(cd "$ROOT" && "$COMPILER" --strict-includes source/mombot.ts)

mkdir -p "$LIVE_HELP" "$LIVE_INCLUDE" "$RELEASE_HELP" "$RELEASE_INCLUDE"

sync_runtime_dir() {
  local dir="$1"

  if [[ ! -d "$SOURCE/$dir" ]]; then
    return
  fi

  mkdir -p "$RELEASE_TREE/$dir"
  rsync -a --delete --prune-empty-dirs \
    --include='*/' \
    --exclude='*.ts' \
    --exclude='*.ts_*' \
    --exclude='*.t.o' \
    --exclude='wsst2.cts' \
    --exclude='.DS_Store' \
    --include='*' \
    "$SOURCE/$dir/" "$RELEASE_TREE/$dir/"
}

for dir in commands modes daemons startups preload; do
  sync_runtime_dir "$dir"
done

for dir in commands modes daemons startups preload; do
  if [[ -d "$RELEASE_TREE/$dir" ]]; then
    find "$RELEASE_TREE/$dir" -type f \( -name '*.ts' -o -name '*.ts_*' -o -name '*.t.o' \) -delete
    find "$RELEASE_TREE/$dir" -type f -name 'wsst2.cts' -delete
    find "$RELEASE_TREE/$dir" -depth -type d -empty -delete
  fi
done

echo "Synced runtime artifacts from $SOURCE to $RELEASE_TREE"

"$SCRIPTING_WIKI_BUILDER"
if [[ ! -f "$WIKI_HTML" ]]; then
  echo "Mombot scripting wiki build did not produce: $WIKI_HTML" >&2
  exit 1
fi

(cd "$INCLUDE_WIKI_DIR" && python3 "$INCLUDE_WIKI_GENERATOR")
if [[ ! -f "$INCLUDE_WIKI_HTML" ]]; then
  echo "Mombot include reference build did not produce: $INCLUDE_WIKI_HTML" >&2
  exit 1
fi

rsync -a --delete \
  --exclude='modes/cashing/wsst2.ts' \
  "$ROOT/source/" "$HELP_SOURCE/"

"$HELP_GENERATOR" \
  --source-root "$HELP_SOURCE" \
  --out-dir "$GENERATED_HELP" \
  --compare-dir "$LIVE_HELP"

find "$GENERATED_HELP" -maxdepth 1 -type f -iname 'wsst2.txt' -delete

generated_help_count="$(find "$GENERATED_HELP" -type f -name '*.txt' | wc -l | tr -d ' ')"
echo "Generated $generated_help_count help files from source into $GENERATED_HELP"

rsync -a --delete "$GENERATED_HELP/" "$LIVE_HELP/"
echo "Synced generated help files to $LIVE_HELP"

rsync -a --delete --exclude='.DS_Store' "$SOURCE_INCLUDE/" "$LIVE_INCLUDE/"
echo "Synced source include files to $LIVE_INCLUDE"

cp "$SOURCE_ALIASES" "$RELEASE_TREE/aliases.cfg"
echo "Copied $SOURCE_ALIASES to $RELEASE_TREE/aliases.cfg"

cp "$SOURCE_MOMBOT_CFG" "$RELEASE_TREE/mombot.cfg"
echo "Copied $SOURCE_MOMBOT_CFG to $RELEASE_TREE/mombot.cfg"

cp "$SOURCE/mombot-version.json" "$RELEASE_TREE/mombot-version.json"
cp "$SOURCE/mombot-version.json" "$LIVE_ROOT/mombot-version.json"
cp "$SOURCE_MOMBOT_CTS" "$LIVE_ROOT/mombot.cts"
cp "$SOURCE_MOMBOT_CTS" "$RELEASE_TREE/mombot.cts"
echo "Copied $SOURCE_MOMBOT_CTS to $RELEASE_TREE/mombot.cts"

cp "$WIKI_HTML" "$RELEASE_TREE/Mombot_Scripting.html"
echo "Copied $WIKI_HTML to $RELEASE_TREE/Mombot_Scripting.html"

cp "$WIKI_HTML" "$LIVE_SCRIPTING_WIKI"
echo "Copied $WIKI_HTML to $LIVE_SCRIPTING_WIKI"

cp "$INCLUDE_WIKI_HTML" "$RELEASE_TREE/Mombot_Reference.html"
echo "Copied $INCLUDE_WIKI_HTML to $RELEASE_TREE/Mombot_Reference.html"

cp "$INCLUDE_WIKI_HTML" "$LIVE_INCLUDE_WIKI"
echo "Copied $INCLUDE_WIKI_HTML to $LIVE_INCLUDE_WIKI"

rsync -a --delete "$GENERATED_HELP/" "$RELEASE_HELP/"

help_count="$(find "$RELEASE_HELP" -type f | wc -l | tr -d ' ')"
echo "Synced $help_count generated help files to $RELEASE_HELP"

rsync -a --delete --exclude='.DS_Store' "$SOURCE_INCLUDE/" "$RELEASE_INCLUDE/"

include_count="$(find "$RELEASE_INCLUDE" -type f | wc -l | tr -d ' ')"
echo "Synced $include_count source include files to $RELEASE_INCLUDE"

find "$RELEASE_TREE" -type f \( -iname 'wsst2.ts' -o -iname 'wsst2.cts' -o -iname 'wsst2.txt' \) -delete

rm -f "$ZIP_PATH"
(cd "$RELEASE_ROOT" && zip -qr "$(basename "$ZIP_PATH")" mombot)

echo "Created $ZIP_PATH"
