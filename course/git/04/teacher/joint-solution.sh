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
sed -i.bak 's|<!-- Капитан: главная, ветка feature/home -->|<h1>Ремонт за один день</h1>|' index.html && rm index.html.bak
git commit -q -am "Главная"
git push -q -u origin feature/home 2>/dev/null
(cd ../partner && git switch -q -c feature/services && sed -i.bak 's|<!-- Напарник: услуги, ветка feature/services -->|<h1>Наши услуги</h1>|' services.html && rm services.html.bak && git commit -q -am "Услуги" && git push -q -u origin feature/services 2>/dev/null)
git fetch -q
git branch -r
# шаг 4 — два PR слиты на GitHub
git clone -q ../github.git ../web
merge_pr feature/home
merge_pr feature/services
# шаг 5
git switch -q main
git pull -q
grep -l "Ремонт за один день" *.html
grep -l "Наши услуги" *.html
# шаг 6
git branch -q -d feature/home
git push -q origin --delete feature/home 2>/dev/null
(cd ../partner && git switch -q main && git pull -q && git branch -q -d feature/services && git push -q origin --delete feature/services 2>/dev/null)
git fetch -q --prune
git branch -r
