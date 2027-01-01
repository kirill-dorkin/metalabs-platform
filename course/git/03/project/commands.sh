# Команды проекта. Терминал открыт в папке сайта.
# ▸ 1
git init
git add .
git commit -m "Дом на дереве"
# ◂
# ▸ 2
git switch -c feature/lights
echo ".lights { opacity: 1; }" >> lights.css
git add .
git commit -m "Зажгли фонари"
git branch
# ◂
# ▸ 3
git switch main
git log --format=%s
# ◂
# ▸ 4
git merge feature/lights
# ◂
# ▸ 5
git switch -c feature/sunset
echo "body { background: #f0803c; }" > sky.css
git add .
git commit -m "Оранжевое небо"
git switch main
echo "body { background: #3b1d6e; }" > sky.css
git add .
git commit -m "Фиолетовое небо"
# ◂
# ▸ 6
git merge feature/sunset
git status --short
cat sky.css
# ◂
# ▸ 7
echo "body { background: linear-gradient(#3b1d6e, #f0803c); }" > sky.css
git add .
git commit -m "Закат из двух цветов"
# ◂
