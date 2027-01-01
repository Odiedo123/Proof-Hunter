#!/bin/bash
# Sets up the weekly problem refresh. Run publish_github.sh first.
set -e
cd "$(dirname "$0")"

if ! gh secret list | grep -q FIREBASE_SERVICE_ACCOUNT; then
  echo "Answer No to the build script and No to deploying on merge."
  firebase init hosting:github
fi
rm -f .github/workflows/firebase-hosting-*.yml

secret=$(gh secret list | awk '/FIREBASE_SERVICE_ACCOUNT/{print $1; exit}')
[ -n "$secret" ] || { echo "No Firebase secret found on GitHub. Send a screenshot of the messages above."; exit 1; }
sed -i "s/SECRET_NAME/$secret/" .github/workflows/update-problems.yml

git add -A
git diff --cached --quiet || git commit -m "Weekly problem updates"
git pull --rebase -X theirs origin main
git push
sleep 10
gh workflow run update-problems.yml
echo
echo "STARTED. Wait a few seconds, then run: gh run watch"
