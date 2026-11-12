# React #11. Redux Toolkit: архитектура

## Название урока
```
React #11. Redux Toolkit: архитектура
```

## Домашнее задание — описание
```
«Стор магазина»

Архитектура данных магазина на Redux Toolkit — пока без React, в терминале: срезы товаров, корзины и пользователя, корзина хранит только id, селекторы считают строки и итог, выход очищает корзину (extraReducers), свой middleware-логгер печатает все действия.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start — вывод в терминале.
4. ТЗ — в src/main.ts. Срезы и стор — в отдельных файлах (названия в ТЗ).
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• три среза createSlice и стор configureStore;
• типы RootState и AppDispatch;
• extraReducers: выход → корзина пуста;
• селекторы строк, итога и количества;
• middleware-логгер и сценарий покупки.

В конце main.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.
```

## Материалы — загрузить ZIP
- `materials/joint.zip` — практика вместе
- `materials/solo.zip` — самостоятельная
- `materials/homework.zip` — домашнее задание

## Доп. ссылки
| Название | URL |
|---|---|
| Презентация к уроку | https://metalabs-platform.vercel.app/react/11/ |
| ТЗ домашки онлайн | https://metalabs-platform.vercel.app/view/?l=react/11&p=homework |
| Шпаргалка | https://metalabs-platform.vercel.app/react/11/materials/SUMMARY.md |
