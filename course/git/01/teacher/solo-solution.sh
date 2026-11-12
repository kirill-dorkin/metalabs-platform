# Решение «Коммиты по одному»
set -e
git config --global user.name "Айгерим"
git config --global user.email "aigerim@photo.kg"
git config --global init.defaultBranch main
git init -q
git status --short
git add index.html
git status --short
git commit -q -m "Разметка визитки"
git status --short
git add style.css
git commit -q -m "Стили визитки"
git log --format=%s
