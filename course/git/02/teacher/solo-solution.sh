# Решение «Второй компьютер». GitHub — голый репозиторий ../github.git.
set -e
git config --global user.name "Айгерим"
git config --global user.email "aigerim@photo.kg"
git config --global init.defaultBranch main
git init -q
git add .
git commit -q -m "Визитка"
git init -q --bare ../github.git
git remote add origin ../github.git
git push -q -u origin main 2>/dev/null
git status -sb | head -1
cd ..
git clone -q github.git vizitka-copy
cd vizitka-copy
git log --format=%s
sed -i.bak 's|<p>Снимаю свадьбы и семьи.</p>|<p>Снимаю свадьбы и семьи.</p><p>Телефон: 0555 12 34 56</p>|' index.html && rm index.html.bak
git add .
git commit -q -m "Телефон в визитке"
git push -q 2>/dev/null
git status -sb | head -1
cd ../solo
git pull -q
git log --format=%s
