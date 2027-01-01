# Решение «Две ветки без конфликта»
set -e
git config --global user.name "Айгерим"
git config --global user.email "aigerim@photo.kg"
git config --global init.defaultBranch main
n=0
commit() { n=$((n + 1)); GIT_AUTHOR_DATE="2026-10-30T10:00:0$n" GIT_COMMITTER_DATE="2026-10-30T10:00:0$n" git commit -q "$@"; }
# шаг 1
git init -q
git add .
commit -m "Визитка"
git branch
# шаг 2: ветки меняют разные файлы
git switch -q -c feature/city
sed -i.bak 's|<p>Снимаю свадьбы и семьи.</p>|<p>Снимаю свадьбы и семьи.</p>\
  <p>Работаю в Бишкеке.</p>|' index.html && rm index.html.bak
commit -am "Город"
git switch -q main
git switch -q -c feature/color
printf 'h1 {\n  color: #7a3b5e;\n}\n' >> style.css
commit -am "Цвет имени"
git branch
# шаг 3: первое слияние перемотка, у второго свой коммит
git switch -q main
git merge -q feature/city
GIT_AUTHOR_DATE="2026-10-30T10:00:09" GIT_COMMITTER_DATE="2026-10-30T10:00:09" git merge -q feature/color -m "Объединили ветки"
git branch -q -d feature/city feature/color
git branch
git log --format=%s --graph
