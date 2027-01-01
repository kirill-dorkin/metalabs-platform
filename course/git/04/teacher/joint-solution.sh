# Решение «Старт проекта в паре». GitHub — голый репозиторий ../github.git,
# напарник — клон ../partner, кнопка «Merge pull request» — слияние в клоне ../web.
set -e
git config --global user.name "Капитан"
git config --global user.email "captain@tandyr.kg"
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
sed -i.bak 's|<!-- Капитан: главная, ветка feature/home -->|<h1>Хлеб из печи с 7 утра</h1>|' index.html && rm index.html.bak
git commit -q -am "Главная"
git push -q -u origin feature/home 2>/dev/null
(cd ../partner && git switch -q -c feature/menu && sed -i.bak 's|<!-- Напарник: выпечка, ветка feature/menu -->|<h1>Наша выпечка</h1>|' menu.html && rm menu.html.bak && git commit -q -am "Выпечка" && git push -q -u origin feature/menu 2>/dev/null)
git fetch -q
git branch -r
# шаг 4 — два PR слиты на GitHub
git clone -q ../github.git ../web
merge_pr feature/home
merge_pr feature/menu
# шаг 5
git switch -q main
git pull -q
grep -l "Хлеб из печи с 7 утра" *.html
grep -l "Наша выпечка" *.html
# шаг 6
git branch -q -d feature/home
git push -q origin --delete feature/home 2>/dev/null
(cd ../partner && git switch -q main && git pull -q && git branch -q -d feature/menu && git push -q origin --delete feature/menu 2>/dev/null)
git fetch -q --prune
git branch -r
