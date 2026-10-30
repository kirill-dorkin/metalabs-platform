# Решение «Сайт в интернете». GitHub — голый репозиторий ../github.git, правка на сайте — клон ../web.
set -e
git config --global user.name "Эмир"
git config --global user.email "emir@usy.kg"
git config --global init.defaultBranch main
show() { out="$("$@")"; if [ -n "$out" ]; then echo "$out"; else echo "(пусто)"; fi; }
git init -q
echo "SUMMARY.md" > .gitignore
git add .
git commit -q -m "Сайт барбершопа"
show git status --short
printf '# Барбершоп Усы\nСайт: https://emir.github.io/barbershop/\n' > README.md
git add .
git commit -q -m "README со ссылкой на сайт"
git log --format=%s
git init -q --bare ../github.git
git remote add origin ../github.git
git push -q -u origin main 2>/dev/null
git remote
git status -sb | head -1
git clone -q ../github.git ../web
(cd ../web && sed -i.bak 's/600 сом/700 сом/' index.html && rm index.html.bak && git commit -q -am "Update index.html" && git push -q 2>/dev/null)
git pull -q
git log --format=%s
sed -i.bak 's/#1d1f24/#c2531d/' style.css && rm style.css.bak
git add .
git commit -q -m "Оранжевый заголовок"
git push -q 2>/dev/null
git status -sb | head -1
