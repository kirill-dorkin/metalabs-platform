# Решение «Коммиты по одному»
set -e
git config --global user.name "Айгерим"
git config --global user.email "aigerim@photo.kg"
git config --global init.defaultBranch main
show() { out="$("$@")"; if [ -n "$out" ]; then echo "$out"; else echo "(пусто)"; fi; }
git init -q
git status --short
git add index.html
git status --short
git commit -q -m "Разметка визитки"
git status --short
git add style.css
git commit -q -m "Стили визитки"
# TASK.md в проверке нет, поэтому пусто; у ученика остаётся ?? TASK.md
show git status --short
git log --format=%s
