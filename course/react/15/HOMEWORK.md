# React #15. TanStack Query: серверное состояние

## Название урока
```
React #15. TanStack Query: серверное состояние
```

## Домашнее задание — описание
```
«Каталог на React Query»

Каталог, где все данные с сервера идут через TanStack Query: свои хуки запросов, ключи с параметрами, кэш и staleTime, список без мигания (placeholderData), сортировка через select, предзагрузка деталей при наведении, общий индикатор загрузки и «Повторить» при ошибке.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — откройте адрес из терминала.
4. ТЗ — в src/App.tsx. Запросы — в src/api.ts, хуки — в src/hooks/useCatalog.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• функции запросов и свои хуки useCategories / useProducts / useDetails;
• ключи с параметрами, staleTime, enabled;
• placeholderData и select;
• prefetchQuery при наведении;
• useIsFetching и «Повторить» при ошибке.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.
```

## Материалы — загрузить ZIP
- `materials/joint.zip` — практика вместе
- `materials/solo.zip` — самостоятельная
- `materials/homework.zip` — домашнее задание

## Доп. ссылки
| Название | URL |
|---|---|
| Презентация к уроку | https://metalabs-platform.vercel.app/react/15/ |
| ТЗ домашки онлайн | https://metalabs-platform.vercel.app/view/?l=react/15&p=homework |
| Шпаргалка | https://metalabs-platform.vercel.app/react/15/materials/SUMMARY.md |
