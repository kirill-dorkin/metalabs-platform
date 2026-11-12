# Решение «История своего сайта»
set -e
git config --global user.name "Эмир"
git config --global user.email "emir@usy.kg"
git config --global init.defaultBranch main
show() { out="$("$@")"; if [ -n "$out" ]; then echo "$out"; else echo "(пусто)"; fi; }
git init -q
git status --short
echo "drafts/" > .gitignore
git status --short
git add .
git commit -q -m "Первая версия сайта"
git log --format=%s
sed -i.bak 's|<p>Стрижка — 600 сом</p>|<p>Стрижка — 600 сом</p>\n  <p>Борода — 300 сом</p>|' index.html && rm index.html.bak
git diff --name-only
git add .
git commit -q -m "Цена на бороду"
sed -i.bak 's/#1d1f24/#c2531d/' style.css && rm style.css.bak
git add .
git commit -q -m "Оранжевый заголовок"
git log --format=%s
: > style.css
git restore style.css
show git status --short
grep -c "color" style.css
