# React #13. Асинхронность в Redux: createAsyncThunk

## Название урока
```
React #13. Асинхронность в Redux: createAsyncThunk
```

## Домашнее задание — описание
```
«Загрузка через thunk»

Каталог, который загружает данные через Redux: категории и товары каждой категории — thunk-ами. Статус и ошибка для каждой категории (action.meta.arg), кэш через condition, своя ошибка через rejectWithValue, «Повторить», селекторы «сколько в кэше» и «идёт ли загрузка», сброс кэша.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — откройте адрес из терминала.
4. ТЗ — в src/App.tsx, срез — в src/catalogSlice.ts (заготовка есть).
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• thunk категорий и thunk товаров с аргументом;
• extraReducers по action.meta.arg: loading / ok / error;
• кэш через condition, «Повторить»;
• rejectWithValue — понятный текст ошибки;
• createSelector для кэша, индикатор загрузки, сброс кэша.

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
| Презентация к уроку | https://metalabs-platform.vercel.app/react/13/ |
| ТЗ домашки онлайн | https://metalabs-platform.vercel.app/view/?l=react/13&p=homework |
| Шпаргалка | https://metalabs-platform.vercel.app/react/13/materials/SUMMARY.md |
