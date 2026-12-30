#!/usr/bin/env bash
# Start with a clean main checkout. Do not import upstream automation.
set -euo pipefail
read -r current previous < .vulcan/upstream
remote=https://github.com/anomalyco/opencode.git
latest=$(gh api repos/anomalyco/opencode/releases/latest --jq 'select(.draft == false and .prerelease == false) | .tag_name')
[[ $latest =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ && $previous =~ ^[a-f0-9]{40}$ ]]
if [[ "$latest" != "$current" ]]; then
  [[ $(printf '%s\n' "$current" "$latest" | sort -V | tail -1) == "$latest" ]] || exit 1
  git fetch --no-tags --depth=1 "$remote" "$previous" "refs/tags/$latest:refs/tags/$latest"
  next=$(git rev-parse "$latest^{commit}")
  patch=$(mktemp)
  trap 'rm -f "$patch"' EXIT
  git diff --binary --no-renames "$previous" "$next" -- . ':!.github/workflows' ':!.vulcan' ':!website' >"$patch"
  if [[ -s "$patch" ]]; then
    git apply --3way --index "$patch" || {
      echo "::error::Upstream conflict. Resolve the listed paths manually. Nothing has been pushed."
      git status --short
      exit 1
    }
  fi
  printf '%s %s\n' "$latest" "$next" >.vulcan/upstream
  git add .vulcan/upstream
  git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' commit -m "chore: sync OpenCode $latest"
fi
