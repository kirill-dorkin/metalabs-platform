# Решение «Ветки и конфликт». Даты коммитов заданы по порядку, чтобы log был как у ученика.
set -e
git config --global user.name "Айгуль"
git config --global user.email "aigul@utro.kg"
git config --global init.defaultBranch main
n=0
commit() { n=$((n + 1)); GIT_AUTHOR_DATE="2026-10-30T10:00:0$n" GIT_COMMITTER_DATE="2026-10-30T10:00:0$n" git commit -q "$@"; }
# шаг 1
git init -q
git add .
commit -m "Сайт кофейни"
git branch
# шаг 2
git switch -q -c feature/menu
sed -i.bak 's|<p>Свежий кофе каждый день.</p>|<p>Свежий кофе каждый день.</p>\
  <h2>Меню</h2>|' index.html && rm index.html.bak
git add .
commit -m "Раздел меню"
git branch
# шаг 3
git switch -q main
git log --format=%s
# шаг 4
git merge -q feature/menu
git log --format=%s
# шаг 5
git switch -q -c feature/title
sed -i.bak 's|<h1>Кофейня Утро</h1>|<h1>Кофейня Утро — с 8:00</h1>|' index.html && rm index.html.bak
commit -am "Время в заголовке"
git switch -q main
sed -i.bak 's|<h1>Кофейня Утро</h1>|<h1>Кофейня Утро ☕</h1>|' index.html && rm index.html.bak
commit -am "Кофе в заголовке"
git merge -q feature/title >/dev/null 2>&1 || true
git status --short
grep -c "<<<<<<<" index.html
# шаг 6: оставить одну строку h1 без маркеров
awk '/^<<<<<<</{print "  <h1>Кофейня Утро ☕ с 8:00</h1>"; skip=1; next} /^>>>>>>>/{skip=0; next} !skip' index.html > index.tmp && mv index.tmp index.html
grep -c "<<<<<<<" index.html || true
git add .
commit -m "Объединили заголовки"
git log --format=%s
# шаг 7
git branch -q -d feature/menu feature/title
git branch
