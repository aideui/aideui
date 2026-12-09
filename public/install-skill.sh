#!/usr/bin/env bash
#
# Install the aideui-skill skill into Claude Code / Cursor / Codex.
#
#   curl -fsSL https://aideui.com/install-skill.sh | bash
#
# Overrides (environment variables):
#   AIDEUI_AGENT        codex | claude | cursor (default: claude)
#   AIDEUI_SKILLS_DIR   where to install (highest priority)
#   CODEX_SKILLS_DIR    Codex target dir, usually ~/.codex/skills
#   CLAUDE_SKILLS_DIR   Claude/Cursor target dir, usually ~/.claude/skills
#   AIDEUI_BRANCH       git branch to pull from (default: main)
#   AIDEUI_REPO         source repo (default: aideui/aideui)
#   (the former FORGE_* names are still read as a fallback)
#

set -euo pipefail

REPO="${AIDEUI_REPO:-${FORGE_REPO:-aideui/aideui}}"
BRANCH="${AIDEUI_BRANCH:-${FORGE_BRANCH:-main}}"
SKILL_NAME="aideui-skill"
SKILL_SUBDIR="skills/${SKILL_NAME}"
AGENT="${AIDEUI_AGENT:-${FORGE_AGENT:-claude}}"

err() { printf "%s\n" "$*" >&2; }

case "$AGENT" in
  codex)
    DEFAULT_SKILLS_DIR="$HOME/.codex/skills"
    ;;
  claude|cursor)
    DEFAULT_SKILLS_DIR="$HOME/.claude/skills"
    ;;
  *)
    err "Unknown AIDEUI_AGENT: ${AGENT}. Use codex, claude, or cursor."
    exit 1
    ;;
esac

SKILLS_DIR="${AIDEUI_SKILLS_DIR:-${FORGE_SKILLS_DIR:-${CODEX_SKILLS_DIR:-${CLAUDE_SKILLS_DIR:-$DEFAULT_SKILLS_DIR}}}}"
DEST="${SKILLS_DIR}/${SKILL_NAME}"

bold() { printf "\033[1m%s\033[0m\n" "$*"; }
info() { printf "• %s\n" "$*"; }
ok()   { printf "\033[32m✓\033[0m %s\n" "$*"; }
err()  { printf "\033[31m✗\033[0m %s\n" "$*" >&2; }

need() {
  command -v "$1" >/dev/null 2>&1 || { err "Missing dependency: $1"; exit 1; }
}

need git

bold "Installing ${SKILL_NAME} skill from ${REPO}@${BRANCH}"
info "target: ${DEST}"

mkdir -p "$SKILLS_DIR"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# Sparse checkout: only pull the skill subtree, not the whole docs site.
git clone --quiet \
  --filter=blob:none \
  --sparse \
  --depth 1 \
  --branch "$BRANCH" \
  "https://github.com/${REPO}.git" \
  "$TMP/repo"

(
  cd "$TMP/repo"
  git sparse-checkout set --no-cone "$SKILL_SUBDIR" skills/dimensional-drawing skills/dimensional-drawing-motion >/dev/null
)

if [[ ! -d "$TMP/repo/$SKILL_SUBDIR" ]]; then
  err "Skill directory not found in repo: $SKILL_SUBDIR"
  exit 1
fi

for skill in "$SKILL_NAME" dimensional-drawing dimensional-drawing-motion; do
  test -f "$TMP/repo/skills/$skill/SKILL.md"
done
for skill in "$SKILL_NAME" dimensional-drawing dimensional-drawing-motion; do
  rm -rf "${SKILLS_DIR:?}/$skill"
  cp -R "$TMP/repo/skills/$skill" "$SKILLS_DIR/$skill"
done
for legacy in forge-skill forge-react; do
  if [[ -d "$SKILLS_DIR/$legacy" ]]; then
    rm -rf "${SKILLS_DIR:?}/$legacy"
  fi
done

ok "Installed to ${DEST}"
echo
echo "Alternative: npx skills add https://github.com/${REPO} --skill aideui-skill"
echo "Next steps:"
echo "Optional read-only MCP: https://aideui.com/api/mcp (setup: https://aideui.com/docs/mcp)"
echo "  1. Restart Claude Code / Cursor / Codex so the agent picks up the skill."
echo "  2. Try: 'Use the aideui-skill skill to build a dashboard page.'"
echo "  3. Re-run this installer any time to update to the latest version."
