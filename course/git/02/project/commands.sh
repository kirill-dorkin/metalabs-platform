# Команды проекта. Терминал открыт в папке открытки.
# Дома в двух адресах GitHub впишите свой логин.
# ▸ 1
echo "# Открытка для Айдай" > README.md
git init
git add .
git commit -m "Торт без свечей"
# ◂
# ▸ 2
git remote add origin https://github.com/aibek/birthday.git
git remote -v
# ◂
# ▸ 3
git push -u origin main
git status -sb
# ◂
# ▸ 4
git clone https://github.com/aibek/birthday.git ../friend
# ◂
# ▸ 5
echo ".flame { opacity: 1; }" >> party.css
echo ".light { opacity: 1; }" >> party.css
git add .
git commit -m "Зажгли свечи"
git status -sb
git push
# ◂
# ▸ 6
cd ../friend
git fetch
git status -sb
git pull
# ◂
# ▸ 7
echo ".balloons { opacity: 1; }" >> party.css
git add .
git commit -m "Шары от друга"
git push
git log --format=%s
# ◂
