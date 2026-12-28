#!/bin/zsh
# Публикация готового урока: ./scripts/dev/publish.sh html/07 "HTML&CSS #7 «Box Model»"
# build → verify → scan → коммит → scripts/deploy.sh (тесты, сборка, выкладка) → живые проверки.
# Банк тестов уроков собирается при сборке платформы (scripts/build-site.mjs) — отдельный export не нужен.
# Останавливается на первой ошибке. Нужен сервер на :3180 для скана: cd ~/metalabs-platform/course && python3 -m http.server 3180
set -e
cd "$(dirname $0)/../.."
L=$1; T=$2
# Публикуется только курс. Правки сервера, кабинета, движка тестов и сборки выкладываются отдельно:
# ветка → scripts/deploy.sh. Иначе незаконченная правка платформы уйдёт ученикам вместе с уроком.
[ "$(git rev-parse --abbrev-ref HEAD)" = main ] || { echo "✗ публикация урока — только из ветки main"; exit 1; }
OUTSIDE=$(cd .. && git status --porcelain | awk '{print $NF}' | grep -v -E '^(course/|engine/banks/lessons\.json$)' || true)
if [ -n "$OUTSIDE" ]; then
  echo "✗ есть изменения платформы (не курса) — урок с ними не публикуется:"; echo "$OUTSIDE" | sed 's/^/  /'
  echo "  Платформу — через ветку и ../scripts/deploy.sh; затем публикуйте урок."; exit 1
fi
node scripts/build.mjs >/dev/null
node scripts/verify.mjs $L | tail -1
node scripts/verify.mjs $L >/dev/null || { echo "✗ verify"; exit 1; }
if [[ $L == js/* ]]; then node scripts/lint-slides.mjs $L || { echo "✗ слайды (scripts/lint-slides.mjs)"; exit 1; }; fi
S=$(./scripts/dev/scan.sh $L); echo "scan $S"; [ "$S" = '{"problems":[],"warnings":[]}' ] || { echo "✗ scan"; exit 1; }
cd ..
git add -A && git commit -q -m "Add $T

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
./scripts/deploy.sh || { echo "✗ урок закоммичен, но не выложен: исправьте и повторите ./scripts/deploy.sh"; exit 1; }
B=https://metalabs-platform.vercel.app
for u in /$L/ /$L/quiz.json /$L/teacher/JOINT-GUIDE.md /$L/materials/homework.zip /nest/12/quiz.json; do echo "$(curl -s -o /dev/null -w '%{http_code}' $B$u) $u"; done
curl -s "$B/api/lesson/lessons" | grep -o "\"id\":\"$L\"[^}]*"
