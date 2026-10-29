# Публикация проекта

## 1. Проверить сборку
```bash
npm run check     # 0 ошибок TypeScript
npm run build     # папка dist/
npm run preview   # открыть собранную версию локально
```
Пройдите путь пользователя в preview — так увидит его жюри.

## 2. Vercel (или Netlify)
1. Загрузите проект на GitHub (публичный репозиторий команды).
2. vercel.com → Add New → Project → выберите репозиторий.
3. Framework: **Vite**, Build: `npm run build`, Output: `dist` — Vercel подставит сам.
4. Deploy → получите адрес `https://….vercel.app`.

## 3. React Router и прямые ссылки
Без настройки адрес `/habits/2` после F5 даст 404 — сервер не знает про маршруты React.
Добавьте в корень проекта `vercel.json`:
```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```
Для Netlify — файл `public/_redirects`:
```
/*  /index.html  200
```

## 4. Проверить после публикации
- [ ] главная открывается по адресу
- [ ] прямая ссылка на страницу + F5 — работает
- [ ] в консоли нет красного
- [ ] на телефоне (или в режиме телефона) ничего не вылезает
