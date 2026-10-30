# Решение «Ветка для подвала»
set -e
git config --global user.name "Айгерим"
git config --global user.email "aigerim@photo.kg"
git config --global init.defaultBranch main
n=0
commit() { n=$((n + 1)); GIT_AUTHOR_DATE="2026-10-30T10:00:0$n" GIT_COMMITTER_DATE="2026-10-30T10:00:0$n" git commit -q "$@"; }
git init -q
git add .
commit -m "Визитка"
git branch
git switch -q -c feature/footer
sed -i.bak 's|</body>|  <footer>© 2026</footer>\
</body>|' index.html && rm index.html.bak
commit -am "Подвал"
git branch
git switch -q main
git merge -q feature/footer
git branch -q -d feature/footer
git branch
git log --format=%s
