# Решение «Старт проекта в паре». GitHub — голый репозиторий ../github.git,
# напарник — клон ../partner, кнопка «Merge pull request» — слияние в клоне ../web.
set -e
git config --global user.name "Капитан"
git config --global user.email "captain@master.kg"
git config --global init.defaultBranch main
merge_pr() { (cd ../web && git fetch -q && git merge -q --no-ff "origin/$1" -m "Merge pull request from $1" && git push -q 2>/dev/null); }
# шаг 1 — капитан
git init -q
git add .
git commit -q -m "Каркас проекта"
git init -q --bare ../github.git
git remote add origin ../github.git
git push -q -u origin main 2>/dev/null
git status -sb | head -1
# шаг 2 — напарник
git clone -q ../github.git ../partner
(cd ../partner && git log --format=%s)
# шаг 3 — каждый в своей ветке
git switch -q -c feature/home
sed -i.bak 's|<!-- Студент А: раздел «Наши услуги» — в ветке feature/home -->|<h1>Наши услуги</h1>|' index.html && rm index.html.bak
git commit -q -am "Раздел услуг"
git push -q -u origin feature/home 2>/dev/null
(cd ../partner && git switch -q -c feature/contacts && sed -i.bak 's|<!-- Студент Б: раздел «Как нас найти» — в ветке feature/contacts -->|<h1>Как нас найти</h1>|' contacts.html && rm contacts.html.bak && git commit -q -am "Раздел контактов" && git push -q -u origin feature/contacts 2>/dev/null)
git fetch -q
git branch -r
# шаг 4 — два PR слиты на GitHub
git clone -q ../github.git ../web
merge_pr feature/home
merge_pr feature/contacts
# шаг 5
git switch -q main
git pull -q
grep -l "Наши услуги" *.html
grep -l "Как нас найти" *.html
# шаг 6
git branch -q -d feature/home
git push -q origin --delete feature/home 2>/dev/null
(cd ../partner && git switch -q main && git pull -q && git branch -q -d feature/contacts && git push -q origin --delete feature/contacts 2>/dev/null)
git fetch -q --prune
git branch -r
