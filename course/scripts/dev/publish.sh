#!/bin/zsh
# Публикация готового урока: ./scripts/dev/publish.sh html/07 "HTML/CSS #7 «Box Model»"
# export → build → verify → scan → коммит курса и ml-quiz → деплой обоих → живые проверки.
# Останавливается на первой ошибке. Нужен сервер на :3180 (для скана).
set -e
cd "$(dirname $0)/../.."
L=$1; T=$2
node scripts/export-quizzes.mjs
node scripts/build.mjs >/dev/null
node scripts/verify.mjs $L | tail -1 | grep -q "из" && node scripts/verify.mjs $L | tail -1
node scripts/verify.mjs $L >/dev/null || { echo "✗ verify"; exit 1; }
S=$(./scripts/dev/scan.sh $L); echo "scan $S"; [ "$S" = '{"problems":[],"warnings":[]}' ] || { echo "✗ scan"; exit 1; }
SIGN="

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git add -A && git commit -q -m "Add $T$SIGN"
(cd ml-quiz && git add -A && git commit -q -m "Add ${T%% «*} quiz$SIGN")
vercel deploy --prod --yes >/dev/null 2>&1
(cd ml-quiz && vercel deploy --prod --yes >/dev/null 2>&1)
B=https://metalabs-course.vercel.app
for u in /$L/ /$L/quiz.json /$L/teacher/JOINT-GUIDE.md /$L/materials/homework.zip /nest/12/quiz.json; do echo "$(curl -s -o /dev/null -w '%{http_code}' $B$u) $u"; done
curl -s https://metalabs-quiz.vercel.app/api/lessons | grep -o "\"id\":\"$L\"[^}]*"
