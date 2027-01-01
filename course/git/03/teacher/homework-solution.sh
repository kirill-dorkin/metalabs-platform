# Решение «Ветка и Pull Request». GitHub: голый репозиторий ../github.git; кнопка Merge и правка владельца: клон ../web.
# Часы коммитов идут вперёд, чтобы порядок в git log был как у ученика.
set -e
git config --global user.name "Эмир"
git config --global user.email "emir@usy.kg"
git config --global init.defaultBranch main
n=10
tick() { n=$((n + 1)); export GIT_AUTHOR_DATE="2026-10-30T10:00:$n" GIT_COMMITTER_DATE="2026-10-30T10:00:$n"; }
# кнопка Merge pull request на GitHub: номер, ветка
merge_pr() { tick; (cd ../web && git switch -q main && git pull -q && git merge -q --no-ff "origin/$2" -m "Merge pull request #$1 from emir/$2" && git push -q 2>/dev/null); }
# Git 2.48+ после fetch сам добавляет строку origin/HEAD -> origin/main: её не печатаем, чтобы вывод был одинаков в любой версии
remote_branches() { git branch -r | grep -v HEAD; }
# шаг 1
git init -q
printf 'SUMMARY.md\nTASK.md\n' > .gitignore
git add .
tick; git commit -q -m "Сайт барбершопа"
git init -q --bare ../github.git
git remote add origin ../github.git
git push -q -u origin main 2>/dev/null
git status -sb
# шаг 2
git switch -q -c feature/contacts
printf '<!doctype html>\n<html lang="ru">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>Контакты</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1>Контакты</h1>\n  <a href="tel:+996555112233">Позвонить</a>\n</body>\n</html>\n' > contacts.html
sed -i.bak 's|<p>Стрижка: 600 сом</p>|<p>Стрижка: 600 сом</p>\
  <a href="contacts.html">Контакты</a>|' index.html && rm index.html.bak
git add .
tick; git commit -q -m "Страница контактов"
git push -q -u origin feature/contacts 2>/dev/null
remote_branches
# шаг 3: на GitHub
git clone -q ../github.git ../web
merge_pr 1 feature/contacts
# шаг 4
git switch -q main
git pull -q
git branch -q -d feature/contacts
git push -q origin --delete feature/contacts 2>/dev/null
git branch
remote_branches
# шаг 5: своя правка в ветке
git switch -q -c feature/price
sed -i.bak 's|600 сом|700 сом|' index.html && rm index.html.bak
git add .
tick; git commit -q -m "Новая цена стрижки"
# владелец правит ту же строку на GitHub
tick; (cd ../web && sed -i.bak 's|600 сом|600 сом, с мытьём|' index.html && rm index.html.bak && git commit -q -am "Update index.html" && git push -q 2>/dev/null)
git switch -q main
git pull -q
git switch -q feature/price
git merge -q main >/dev/null 2>&1 || true
git status --short
# шаг 6: оставить одну строку с ценой, без маркеров
awk '/^<<<<<<</{print "  <p>Стрижка: 700 сом, с мытьём</p>"; skip=1; next} /^>>>>>>>/{skip=0; next} !skip' index.html > index.tmp && mv index.tmp index.html
git add .
tick; git commit -q -m "Объединили цены"
git push -q -u origin feature/price 2>/dev/null
merge_pr 2 feature/price
git switch -q main
git pull -q
git branch -q -d feature/price
git push -q origin --delete feature/price 2>/dev/null
grep "сом" index.html
git log --format=%s
remote_branches
# Бонус (часы работы) у каждого свой, поэтому в решении его нет.
