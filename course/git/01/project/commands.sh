# Команды проекта. Терминал открыт в папке сайта.
# ▸ 1
git init
git status --short
# ◂
# ▸ 2
echo "diary.txt" > .gitignore
git status --short
# ◂
# ▸ 3
git add .
git commit -m "Утро на озере"
# ◂
# ▸ 4
echo "body { background: #f0803c; }" >> sky.css
echo ".sun { top: 34%; }" >> sky.css
git diff
git add .
git commit -m "Закат"
# ◂
# ▸ 5
echo "body { background: #141b4d; }" >> sky.css
echo ".sun { top: 9%; background: #f4f1de; }" >> sky.css
echo ".stars { opacity: 1; }" >> sky.css
git add .
git commit -m "Ночь"
# ◂
# ▸ 6
echo "body { display: none; }" >> sky.css
git status --short
git restore sky.css
git status --short
# ◂
# ▸ 7
git log
# ◂
