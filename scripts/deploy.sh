#!/bin/zsh
# Выкладка сайта с ноутбука: Vercel сам ничего не собирает (28.12, сборки на Vercel стоили десятки долларов в месяц).
#   правки → коммиты → ./scripts/deploy.sh            на сайт: тесты и сборка здесь → push в main → готовое в Vercel → проверка сайта
#   ./scripts/deploy.sh --check                       только тесты и сборка, никуда не отправлять
#   ALLOW_LESSON_DEPLOY=1 ./scripts/deploy.sh         во время урока, если Кирилл прямо попросил
set -e
cd "$(dirname $0)/.."
# версия закреплена: установленная 54 не знает Node 26, на котором работает сайт
vercel() { npx -y vercel@69.10.0 "$@"; }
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

# две чистые копии коммита, тесты и сборка одновременно (упаковка сервера идёт минуты на одном ядре). В чистую копию не попадут data/,
# пароли и незаконченные правки; копии удаляются вместе с переменными, которые скачал vercel build
TMP=$(mktemp -d) W=$TMP/site T=$TMP/tests LOG=${TMPDIR:-/tmp}/metalabs-deploy
kids() { for c in $(pgrep -P $1); do kids $c; echo $c; done } # при сбое останавливаем и тесты, и сборку со всеми их процессами
trap 'exit 130' INT TERM PIPE HUP
trap 'cd "$ROOT"; for p in $PT $PB; do kill $(kids $p) $p 2>/dev/null || true; done; wait 2>/dev/null || true; git worktree remove --force "$W" 2>/dev/null || true; git worktree remove --force "$T" 2>/dev/null || true; rm -rf "$TMP"' EXIT
for d in "$W" "$T"; do git worktree add -q --detach "$d" "$SHA"; done
mkdir "$W/.vercel" && cp .vercel/project.json "$W/.vercel/"
echo "тесты и сборка ${SHA:0:8} одновременно, несколько минут…"
# адрес настоящей базы и ключи в тесты не передаём
(cd "$T" && npm install --silent && env -u VERCEL -u DATABASE_URL -u EXAM_SOURCE_DATABASE_URL -u ABLY_API_KEY -u STUDENT_EVENTS_TOKEN npm test) >"$LOG-tests.log" 2>&1 & PT=$!
(cd "$W" && vercel build --prod --yes) >"$LOG-build.log" 2>&1 & PB=$!
BAD=0
wait $PT || { BAD=1; echo "✗ тесты; весь вывод: $LOG-tests.log"; grep -E '^\s*✖' "$LOG-tests.log" | head -20; }
grep -E '^ℹ (tests|pass|fail) ' "$LOG-tests.log" || true
[ $BAD = 0 ] || exit 1
wait $PB || { echo "✗ сборка; весь вывод: $LOG-build.log"; tail -5 "$LOG-build.log"; exit 1; }
cd "$W"
[ "$1" != --check ] || { rm -rf "$LOG-output"; cp -R .vercel/output "$LOG-output"; echo "✓ собирается, никуда не отправлено. Готовый сайт: $LOG-output"; exit 0; }

(cd "$ROOT" && guard) # пока собиралось, мог начаться урок
git push -q origin "$SHA:main"
URL=$(vercel deploy --prebuilt --prod --yes 2>"$TMP/deploy.log") || { tail -20 "$TMP/deploy.log"; echo "✗ Vercel не принял сборку; main уже обновлён, повторите ./scripts/deploy.sh"; exit 1; }
URL=$(echo "$URL" | grep -oE 'https://metalabs-platform-[a-z0-9]+-[a-z0-9-]+\.vercel\.app' | head -1) # в Claude Code vercel отвечает не адресом, а JSON
echo "отправлено: $URL"

FAIL=0
check() { # check <ожидаемый код> <путь>
  local got=$(curl -s -m 30 -o /dev/null -w '%{http_code}' "$SITE$2")
  if [ "$got" = "$1" ]; then echo "  ✓ $got $2"; else echo "  ✗ $got $2 (ждали $1)"; FAIL=1; fi
}
[ -n "$URL" ] && vercel inspect "$SITE" 2>&1 | grep -F "${URL#https://}" >/dev/null && echo "  ✓ на сайте эта сборка" || { echo "  ✗ сайт показывает другую сборку"; FAIL=1; }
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
