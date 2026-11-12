# Решение «Сайт кофейни в интернете». GitHub имитирует голый репозиторий ../github.git,
# правку «на сайте GitHub» — второй клон ../web. Команды ученика — те же.
set -e
git config --global user.name "Айгуль"
git config --global user.email "aigul@utro.kg"
git config --global init.defaultBranch main
# шаг 1
git init -q
git add .
git commit -q -m "Сайт кофейни"
git log --format=%s
# шаг 2
echo "# Кофейня Утро" > README.md
git add .
git commit -q -m "Описание проекта"
git log --format=%s
# шаг 3: «New repository» на GitHub
git init -q --bare ../github.git
git remote add origin ../github.git
git remote
# шаг 4
git push -q -u origin main 2>/dev/null
git status -sb | head -1
# шаг 6: правка в веб-интерфейсе GitHub
git clone -q ../github.git ../web
(cd ../web && echo "Свежий кофе каждый день" >> README.md && git commit -q -am "Update README.md" && git push -q 2>/dev/null)
git pull -q
git log --format=%s
