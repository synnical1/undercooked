#!/usr/bin/env bash
set -Eeuo pipefail

# One-time seed: create a fresh Native Esports Git history and push it to main.
# This script is destructive to the old repository's branch history by design.
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
REPO_URL="${1:-https://github.com/synnical1/native-esports.git}"
REPO_NAME="${REPO_URL#https://github.com/}"
REPO_NAME="${REPO_NAME%.git}"

command -v git >/dev/null 2>&1 || { echo 'git is required.' >&2; exit 1; }
command -v gh >/dev/null 2>&1 || { echo 'GitHub CLI (gh) is required to verify Actions secrets and close old pull requests.' >&2; exit 1; }
[[ -f "$ROOT/index.html" && -f "$ROOT/server/server.mjs" && -f "$ROOT/.github/workflows/deploy.yml" ]] || { echo 'Run this from the complete Native Esports v8 source folder.' >&2; exit 1; }
[[ ! -e "$ROOT/.git" ]] || { echo 'This folder already has a .git directory. Use a fresh extraction of the ZIP to avoid accidentally reusing history.' >&2; exit 1; }

gh auth status -h github.com >/dev/null 2>&1 || { echo 'Authenticate gh first with: gh auth login' >&2; exit 1; }
gh auth setup-git >/dev/null 2>&1

secrets="$(gh secret list --repo "$REPO_NAME" --app actions)"
printf '%s\n' "$secrets" | grep -q '^SYNNICAL_DEPLOY_SSH_KEY[[:space:]]' || { echo 'Missing existing SYNNICAL_DEPLOY_SSH_KEY Actions secret. Do not delete it; restore it before publishing.' >&2; exit 1; }
printf '%s\n' "$secrets" | grep -q '^NATIVE_OWNER_ALLOWED_IPS[[:space:]]' || { echo 'Missing NATIVE_OWNER_ALLOWED_IPS Actions secret. Add it in Settings > Secrets and variables > Actions before publishing.' >&2; exit 1; }

# Validate source before the force push.
node --check "$ROOT/server/server.mjs"
node --test "$ROOT/server/test.mjs"

cd "$ROOT"
git init --initial-branch=main
git config user.name "Native Esports"
git config user.email "nativeesports.com@gmail.com"
git add -A
git commit -m "Initial Native Esports release"
git remote add origin "$REPO_URL"
git ls-remote --exit-code origin HEAD >/dev/null

printf '\nAbout to replace %s main with a new root commit.\n' "$REPO_NAME"
printf 'This removes the old Synnical files and rewrites main history.\n'
read -r -p 'Type RESET-NATIVE-MAIN to continue: ' confirmation
[[ "$confirmation" == 'RESET-NATIVE-MAIN' ]] || { echo 'Cancelled; no GitHub changes made.'; exit 1; }

git push --force origin HEAD:main

# Remove any remaining old branches and tags. New main is preserved.
while read -r ref; do
  branch="${ref#refs/heads/}"
  [[ "$branch" == 'main' ]] && continue
  git push origin --delete "$branch" || true
done < <(git ls-remote --heads origin | awk '{print $2}')
while read -r tag; do
  [[ -z "$tag" ]] && continue
  git push origin --delete "$tag" || true
done < <(git ls-remote --tags origin | awk '$2 !~ /\^\{\}$/ {sub("refs/tags/", "", $2); print $2}' | sort -u)

# Close any historic Synnical pull requests so they cannot be mistaken for current work.
while read -r pr; do
  [[ -z "$pr" ]] && continue
  gh pr close "$pr" --repo "$REPO_NAME" --comment 'Closed during the Native Esports project reset. This Synnical change is no longer in scope.' || true
done < <(gh pr list --repo "$REPO_NAME" --state open --json number --jq '.[].number')

printf '\nNative Esports source has been pushed to main. GitHub Actions should now run the Native deployment workflow.\n'
printf 'Follow the Actions run at: https://github.com/%s/actions\n' "$REPO_NAME"
