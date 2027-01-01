#!/bin/bash
# Saves this folder to your private GitHub repository "proof-hunter". Safe to run again.
set -e
cd "$(dirname "$0")"

git config --global user.name >/dev/null || { read -rp "Your name: " name; git config --global user.name "$name"; }
git config --global user.email >/dev/null || { read -rp "Your GitHub email: " email; git config --global user.email "$email"; }

if ! gh auth status >/dev/null 2>&1; then
  gh auth login -h github.com -p https -w -s workflow
elif ! gh auth status 2>&1 | grep -q workflow; then
  gh auth refresh -h github.com -s workflow
fi
gh auth setup-git

[ -d .git ] || git init -b main
if ! git remote get-url origin >/dev/null 2>&1; then
  if gh repo view proof-hunter >/dev/null 2>&1; then
    git remote add origin "$(gh repo view proof-hunter --json url -q .url).git"
    git fetch origin
    # A fresh folder continues from what is already on GitHub.
    git rev-parse -q --verify HEAD >/dev/null || git reset -q origin/main 2>/dev/null || true
  else
    gh repo create proof-hunter --private --source=.
  fi
fi

git add -A
git diff --cached --quiet || git commit -m "Update Proof Hunter"
git fetch origin
if git rev-parse -q --verify origin/main >/dev/null; then
  # Where both sides changed the same lines, keep the files in this folder.
  git pull --rebase -X theirs origin main
fi
git push -u origin main
echo
echo "SAVED TO GITHUB."
