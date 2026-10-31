# Zerno API — сервер кофейни на NestJS

REST API кофейни Zerno: меню и стоп-лист, заказы гостей с проверкой цен на сервере, доска заказов для бариста, вход сотрудников по JWT, роли и статистика для администратора. К нему подключены сайт гостей (блок 2) и кабинет бариста (блок 3).

🔗 **Кабинет на этом API:** https://ваш-кабинет.vercel.app · **API:** https://ваш-api.onrender.com/health

## Адреса

| Метод и адрес | Кто | Что |
|---|---|---|
| `GET /health` | все | сервер жив |
| `GET /products` | все | меню со стоп-листом |
| `PATCH /products/:id` `{ available }` | сотрудник | поставить в стоп-лист / вернуть |
| `POST /orders` | все (гость) | заказ: цены и сумму считает сервер, всё в транзакции |
| `GET /orders` · `GET /orders/:id` | сотрудник | заказы сегодня и все незакрытые |
| `PATCH /orders/:id/status` `{ status }` | сотрудник | new → cooking → ready → done, отмена; 409 при гонке |
| `POST /auth/login` · `GET /auth/me` | все · сотрудник | вход, кто я |
| `GET /stats/today` | администратор | заказы, выручка, средний чек, топ-5 |

## Стек
NestJS 10 · Prisma 5 · SQLite (PostgreSQL — сменой провайдера) · class-validator · JWT · bcrypt

## Запуск у себя
```bash
npm install
cp .env.example .env      # и поменяйте JWT_SECRET
npm run db:reset          # база + меню + сотрудники + заказы
npm start                 # http://localhost:3000
npm run check:api         # прогон всех запросов
```
Вход: `barista@zerno.kg` / `zerno123`, `admin@zerno.kg` / `admin123` (учебные).

## Что я сделал(а) сам(а)
Модули меню, заказов, входа и статистики, валидация, транзакция заказа, защита от гонки статусов, роли, CORS, подключение кабинета. Сделано на марафоне MetaLabs за 6 часов.
