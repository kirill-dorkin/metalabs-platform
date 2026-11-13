#!/bin/zsh
# Проверка правок платформы на preview-выкладке Vercel — до того, как они попадут к ученикам.
#   git checkout -b <ветка> → правки → коммиты → ./scripts/preview.sh
# npm test → push ветки → ждёт выкладку Vercel (статус коммита в GitHub) → проверки по адресу ветки.
# Если всё хорошо: git checkout main && git merge --ff-only <ветка> && git push
# Preview закрыт входом Vercel. Чтобы скрипт мог его проверить, один раз:
#   Vercel → metalabs-platform → Settings → Deployment Protection → Protection Bypass for Automation → создать секрет,
#   и записать его в файл .env.preview.local (не в git):  VERCEL_AUTOMATION_BYPASS_SECRET=…
set -e
cd "$(dirname $0)/.."
BR=$(git rev-parse --abbrev-ref HEAD)
[ "$BR" != main ] || { echo "✗ из main не нужно — создайте ветку: git checkout -b <имя>"; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "✗ сначала закоммитьте правки:"; git status --short; exit 1; }

echo "тесты…"
npm test >/dev/null 2>&1 || { echo "✗ npm test"; exit 1; }
git checkout -q engine/banks/lessons.json 2>/dev/null || true # сборка в тестах переписывает дату банка

SHA=$(git rev-parse HEAD)
git push -q -u origin "$BR"
REPO=$(gh repo view --json nameWithOwner -q .nameWithOwner)
echo "ждём preview-выкладку ${SHA:0:8}…"
STATE=pending
for i in $(seq 1 90); do
  STATE=$(gh api "repos/$REPO/commits/$SHA/status" --jq .state 2>/dev/null || echo pending)
  [ "$STATE" = pending ] || break
  sleep 10
done
[ "$STATE" = success ] || { echo "✗ выкладка: $STATE — подробности: $(gh api repos/$REPO/commits/$SHA/statuses --jq '.[0].target_url')"; exit 1; }

# адрес ветки: metalabs-platform-git-<ветка>-<команда>.vercel.app (Vercel заменяет всё, кроме букв и цифр, на «-»)
SLUG=$(echo "$BR" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g; s/^-+|-+$//g')
B=${PREVIEW_URL:-https://metalabs-platform-git-$SLUG-bhvgfs-projects.vercel.app}
echo "проверяем $B"
[ -f .env.preview.local ] && source .env.preview.local
BYPASS=()
[ -n "$VERCEL_AUTOMATION_BYPASS_SECRET" ] && BYPASS=(-H "x-vercel-protection-bypass: $VERCEL_AUTOMATION_BYPASS_SECRET")
curl() { command curl "${BYPASS[@]}" "$@"; }
FAIL=0
check() { # check <ожидаемый код> <путь>
  local got=$(curl -s -o /dev/null -w '%{http_code}' "$B$2")
  if [ "$got" = "$1" ]; then echo "  ✓ $got $2"; else echo "  ✗ $got $2 (ждали $1)"; FAIL=1; fi
}
H=$(curl -s "$B/api/health")
if echo "$H" | grep -q '"ok":true' && echo "$H" | grep -q '"sandbox":"ok"' && echo "$H" | grep -q '"slides":"ok"'; then echo "  ✓ /api/health $H"
elif [ -z "$H" ] || echo "$H" | grep -q 'Vercel Authentication\|vercel.com/sso'; then echo "  ✗ preview закрыт входом Vercel: нужен VERCEL_AUTOMATION_BYPASS_SECRET в .env.preview.local (см. начало скрипта)"; exit 1
else echo "  ✗ /api/health $H"; FAIL=1; fi
check 200 /
check 200 /js/20/
check 200 /teacher/
check 404 /js/20/lesson.js
check 404 /nest/12/quiz.json
check 404 /nest/12/teacher/JOINT-GUIDE.md
S=$(curl -s "$B/api/slides/js/20.js")
if echo "$S" | grep -q 'denied: true' && ! echo "$S" | grep -q 'window.LESSON ='; then echo "  ✓ слайды без ссылки не отдаются"; else echo "  ✗ /api/slides/js/20.js без ссылки: $(echo $S | head -c 120)"; FAIL=1; fi
[ $FAIL = 0 ] || { echo "✗ preview с ошибками — в main не сливать"; exit 1; }
echo "✓ preview в порядке. Дальше: git checkout main && git merge --ff-only $BR && git push"
