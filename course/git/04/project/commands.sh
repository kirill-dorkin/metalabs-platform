# Команды проекта. Рядом две папки: me это ваш компьютер,
# timur появится на шаге 2, это компьютер напарника.
# Вы капитан: общий сайт уже на GitHub, Тимур приглашён.
cd me
git init
git add .
git commit -m "Общий сайт"
git remote add origin https://github.com/aibek/five.git
git push -u origin main
# ▸ 1
git switch -c feature/red
echo ".red { opacity: 1; }" >> red.css
git add red.css
git commit -m "Рыжий проснулся"
git push -u origin feature/red
# ◂
# ▸ 2
git clone https://github.com/aibek/five.git ../timur
cd ../timur
git switch -c feature/blue
echo ".blue { opacity: 1; }" >> blue.css
git add blue.css
git commit -m "Синий проснулся"
git push -u origin feature/blue
# ◂
# ▸ 3
cd ../me
git fetch
git switch main
git merge origin/feature/blue
git push
# ◂
# ▸ 4
cd ../timur
git switch main
git pull
git merge origin/feature/red -m "Рыжий и синий вместе"
git push
# ◂
# ▸ 5
cd ../me
git pull
git switch -c feature/star
echo ".star { opacity: 1; }" >> star.css
git add star.css
git commit -m "Звезда"
git push -u origin feature/star
# ◂
