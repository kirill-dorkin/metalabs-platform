# Памятка: публикация проекта

Публикует один человек: тот, у кого в аккаунте GitHub лежит репозиторий команды.

## 1. Проверить сборку у себя
```bash
npm run check     # 0 ошибок TypeScript
npm run build     # готовый сайт в папке dist/
npx vite preview  # открыть собранную версию
```
Пройдите путь из демо в собранной версии: такой сайт и увидят люди.

## 2. Отправить код на GitHub
Сначала в корне проекта файл `.gitignore`, в нём две строки:
```
node_modules/
dist/
```
Потом коммит и `git push`. Репозиторий публичный (Public).

Папка `node_modules` уже попала на GitHub? `.gitignore` не убирает то, что уже в коммите. Уберите её из Git,
на диске папка останется:
```bash
git rm -r --cached node_modules
git commit -m "Убрали node_modules из репозитория"
git push
```

## 3. Опубликовать на Vercel
1. Откройте vercel.com и войдите через GitHub.
2. Add New → Project → выберите репозиторий команды → Import.
3. Framework Preset: **Vite**. Build Command `npm run build` и Output Directory `dist` Vercel подставит сам.
4. Deploy. Через минуту появится адрес вида `https://….vercel.app`.

Дальше сайт обновляется сам после каждого `git push` в `main`.

## 4. Прямые ссылки и F5
Без настройки адрес `/habits/2` после F5 отвечает «404»: сервер не знает адресов React Router.
Нужен файл `vercel.json` в корне проекта, рядом с `package.json`:
```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```
Публикуете на Netlify? Вместо него файл `public/_redirects` с одной строкой:
```
/*  /index.html  200
```

## Если не получилось
| Что видно | В чём дело |
|---|---|
| на ноутбуке собирается, на Vercel `Cannot find module` | имя файла и `import` отличаются большой буквой: для Vercel `habitpage.tsx` и `HabitPage.tsx` это разные файлы |
| Vercel пишет ошибку TypeScript | `npm run check` на ноутбуке покажет ту же строку |
| сайт старый | правка не дошла до `main`: проверьте на GitHub, есть ли там ваш коммит |
| у друга в приложении нет ваших записей | так и есть: учебный сервер хранит данные в браузере, у каждого они свои |
