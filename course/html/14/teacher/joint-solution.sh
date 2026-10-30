# Решение «История сайта кофейни»: те же команды, что ученик пишет в терминале.
set -e
git config --global user.name "Айгуль"
git config --global user.email "aigul@utro.kg"
git config --global init.defaultBranch main
show() { out="$("$@")"; if [ -n "$out" ]; then echo "$out"; else echo "(пусто)"; fi; }

# шаг 1
git init -q
git status --short
# шаг 2
echo "notes.txt" > .gitignore
git status --short
# шаг 3
git add .
git commit -q -m "Первая версия сайта"
git log --format=%s
# шаг 4
sed -i.bak 's/#6b3e26/#2f6f57/' style.css && rm style.css.bak
git status --short
git diff --name-only
# шаг 5
git add .
git commit -q -m "Новый цвет заголовка"
git log --format=%s
# шаг 6
sed -i.bak '/<h1>/d' index.html && rm index.html.bak
git restore index.html
show git status --short
grep -c "<h1>" index.html
