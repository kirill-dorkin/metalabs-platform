# Решение «Ветка и Pull Request». GitHub — голый репозиторий ../github.git; «Merge pull request» — merge в клоне ../web.
set -e
git config --global user.name "Эмир"
git config --global user.email "emir@usy.kg"
git config --global init.defaultBranch main
git init -q
echo "SUMMARY.md" > .gitignore
git add .
git commit -q -m "Сайт барбершопа"
git init -q --bare ../github.git
git remote add origin ../github.git
git push -q -u origin main 2>/dev/null
git status -sb | head -1
git switch -q -c feature/contacts
printf '<!doctype html>\n<html lang="ru">\n<head>\n  <meta charset="UTF-8">\n  <title>Контакты</title>\n</head>\n<body>\n  <h1>Контакты</h1>\n</body>\n</html>\n' > contacts.html
git add .
git commit -q -m "Страница контактов"
git push -q -u origin feature/contacts 2>/dev/null
git branch -r
git clone -q ../github.git ../web
(cd ../web && git merge -q --no-ff origin/feature/contacts -m "Merge pull request #1 from emir/feature/contacts" && git push -q 2>/dev/null)
git switch -q main
git pull -q
ls contacts.html
git branch -q -d feature/contacts
git push -q origin --delete feature/contacts 2>/dev/null
git fetch -q --prune
git branch -r
