#!/bin/zsh
# Выкладка сайта с ноутбука: Vercel сам ничего не собирает (28.12, сборки на Vercel стоили десятки долларов в месяц).
#   правки → коммиты → ./scripts/deploy.sh            на сайт: тесты и сборка здесь → push в main → готовое в Vercel → проверка сайта
#   ./scripts/deploy.sh --check                       только тесты и сборка, никуда не отправлять
#   ALLOW_LESSON_DEPLOY=1 ./scripts/deploy.sh         во время урока, если Кирилл прямо попросил
set -e
cd "$(dirname $0)/.."
ROOT=$PWD SITE=https://metalabs-platform.vercel.app
[ -z "$(git status --porcelain)" ] || { echo "✗ сначала закоммитьте правки:"; git status --short; exit 1; }
[ -f .vercel/project.json ] || { echo "✗ нет .vercel/project.json: запускайте из основной папки или выполните vercel link"; exit 1; }
SHA=$(git rev-parse HEAD)

# те же проверки, что у хука: не урок, STATUS.md, журнал
guard() {
  local out=$(echo "{\"cwd\":\"$ROOT\",\"tool_input\":{\"command\":\"ALLOW_LESSON_DEPLOY=${ALLOW_LESSON_DEPLOY:-0} git push origin HEAD:main\"}}" | GUARD_DEPLOY=1 node scripts/guard-push.mjs)
  [ -z "$out" ] || { echo "✗ $out"; exit 1; }
}
if [ "$1" != --check ]; then
  guard
  git fetch -q origin main
  git merge-base --is-ancestor origin/main HEAD || { echo "✗ в main на GitHub есть коммиты, которых здесь нет: git rebase origin/main"; exit 1; }
fi

# чистая копия коммита: в сборку не попадут data/, пароли и незаконченные правки; удаляется вместе с переменными, которые скачал vercel build
TMP=$(mktemp -d) W=$TMP/site
trap 'cd "$ROOT"; git worktree remove --force "$W" 2>/dev/null; rm -rf "$TMP"' EXIT
git worktree add -q --detach "$W" "$SHA"
mkdir "$W/.vercel" && cp .vercel/project.json "$W/.vercel/"
cd "$W"
echo "тесты и сборка ${SHA:0:8} (npm test внутри, см. buildCommand в vercel.json)…"
vercel build --prod --yes >"$TMP/build.log" 2>&1 || { cp "$TMP/build.log" "${TMPDIR:-/tmp}/metalabs-build.log"; grep -E '^(✖|not ok|Error|✗|ℹ fail)' "$TMP/build.log" | tail -30; echo "✗ тесты или сборка; весь вывод: ${TMPDIR:-/tmp}/metalabs-build.log"; exit 1; }
grep -E '^ℹ (tests|pass|fail) ' "$TMP/build.log" || true
[ "$1" != --check ] || { echo "✓ собирается, никуда не отправлено"; exit 0; }

(cd "$ROOT" && guard) # пока собиралось, мог начаться урок
git push -q origin "$SHA:main"
URL=$(vercel deploy --prebuilt --prod --yes 2>"$TMP/deploy.log") || { tail -20 "$TMP/deploy.log"; echo "✗ Vercel не принял сборку; main уже обновлён, повторите ./scripts/deploy.sh"; exit 1; }
echo "отправлено: $URL"

FAIL=0
check() { # check <ожидаемый код> <путь>
  local got=$(curl -s -m 30 -o /dev/null -w '%{http_code}' "$SITE$2")
  if [ "$got" = "$1" ]; then echo "  ✓ $got $2"; else echo "  ✗ $got $2 (ждали $1)"; FAIL=1; fi
}
vercel inspect "$SITE" 2>&1 | grep -qF "${URL#https://}" && echo "  ✓ на сайте эта сборка" || { echo "  ✗ сайт показывает другую сборку"; FAIL=1; }
H=$(curl -s -m 30 "$SITE/api/health")
if echo "$H" | grep -q '"ok":true' && echo "$H" | grep -q '"sandbox":"ok"' && echo "$H" | grep -q '"slides":"ok"'; then echo "  ✓ /api/health"; else echo "  ✗ /api/health $H"; FAIL=1; fi
check 200 /
check 200 /js/20/
check 200 /teacher/
check 404 /js/20/lesson.js
check 404 /nest/12/quiz.json
check 404 /nest/12/teacher/JOINT-GUIDE.md
S=$(curl -s -m 30 "$SITE/api/slides/js/20.js")
if echo "$S" | grep -q 'denied: true' && ! echo "$S" | grep -q 'window.LESSON ='; then echo "  ✓ слайды без ссылки не отдаются"; else echo "  ✗ /api/slides/js/20.js без ссылки: $(echo $S | head -c 120)"; FAIL=1; fi
[ $FAIL = 0 ] || { echo "✗ сайт с ошибками. Вернуть прежнюю версию: vercel rollback"; exit 1; }
echo "✓ на сайте: $SITE"
