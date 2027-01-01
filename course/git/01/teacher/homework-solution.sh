# Решение «История своего сайта»
set -e
git config --global user.name "Эмир"
git config --global user.email "emir@usy.kg"
git config --global init.defaultBranch main
# шаг 1
git init -q
git status --short
# шаг 2
echo "drafts/" > .gitignore
git status --short
# шаг 3
git add .
git commit -q -m "Сайт барбершопа"
git log --format=%s
# шаг 4
sed -i.bak 's|<p>Стрижка: 600 сом</p>|<p>Стрижка: 600 сом</p>\n  <p>Борода: 300 сом</p>|' index.html && rm index.html.bak
git diff --name-only
git add .
git commit -q -m "Цена на бороду"
# шаг 5
printf '\np {\n  font-size: 28px;\n}\n' >> style.css
git add .
git commit -q -m "Крупные цены"
git log --format=%s
# шаг 6: нужная правка в index.html и испорченный style.css
sed -i.bak 's|<p>Борода: 300 сом</p>|<p>Борода: 300 сом</p>\n  <a href="tel:+996555112233">Позвонить</a>|' index.html && rm index.html.bak
: > style.css
git status --short
# шаг 7: вернуть только style.css
git restore style.css
git status --short
git add .
git commit -q -m "Телефон для записи"
git log --format=%s
# Бонус (своя правка) у каждого свой, поэтому в решении его нет.
