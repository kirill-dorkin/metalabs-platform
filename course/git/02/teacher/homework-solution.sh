# Решение «Сайт в интернете». GitHub это голый репозиторий ../github.git, правка на сайте GitHub сделана в клоне ../web.
set -e
git config --global user.name "Эмир"
git config --global user.email "emir@usy.kg"
git config --global init.defaultBranch main
show() { out="$("$@")"; if [ -n "$out" ]; then echo "$out"; else echo "(пусто)"; fi; }
# шаг 1
git init -q
printf 'SUMMARY.md\nTASK.md\n' > .gitignore
git add .
git commit -q -m "Сайт барбершопа"
show git status --short
git log --format=%s
# шаг 2
git init -q --bare ../github.git
git remote add origin ../github.git
git push -q -u origin main 2>/dev/null
git status -sb
# шаг 3: Settings → Pages → main / (root) → Save
# шаг 4
printf '# Барбершоп Усы\n\nСайт: https://emir.github.io/barbershop/\n' > README.md
git add .
git commit -q -m "README со ссылкой на сайт"
git push -q 2>/dev/null
git log --format=%s
# шаг 5: правка на сайте GitHub, потом забрать её
git clone -q ../github.git ../web
(cd ../web && sed -i.bak 's/600 сом/700 сом/' index.html && rm index.html.bak && git commit -q -am "Update index.html" && git push -q 2>/dev/null)
git fetch -q
git status -sb
git pull -q
git log --format=%s
grep -o "700 сом" index.html
# шаг 6
cd ..
git clone -q "$PWD/github.git" barbershop-copy
cd barbershop-copy
git log --format=%s
grep -o "700 сом" index.html
cd ../homework
# шаг 7
sed -i.bak 's|  <h1>|  <img src="img/Logo.svg" alt="Логотип барбершопа Усы">\n  <h1>|' index.html && rm index.html.bak
git add .
git commit -q -m "Логотип на сайте"
git push -q 2>/dev/null
git status -sb
git ls-files
# Бонус (отказ rejected) в решении не повторяем: git pull --no-rebase --no-edit, потом git push.
