# NestJS #5. Жизненный цикл запроса

## Название урока
```
NestJS #5. Жизненный цикл запроса
```

## Домашнее задание — описание
```
«Фильтры и интерсепторы»

Глобальная охрана и обработка ответов: guard с ключом API для всего приложения и декоратор @Public() через Reflector, interceptor-обёртка { data }, кэш на interceptor, фильтр @Catch() — единый формат ошибок, 500 без подробностей и журнал неожиданных ошибок.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm start — http://localhost:3000 (после изменений — Ctrl+C и снова npm start).
4. Проверка: npm run check:api — сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (5 шагов):
• ApiKeyGuard через APP_GUARD и фильтр @Catch() через APP_FILTER;
• WrapInterceptor: ответы → { data };
• @Public() — SetMetadata + Reflector;
• CacheInterceptor для /rates;
• журнал неожиданных ошибок.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.
```

## Материалы — загрузить ZIP
- `materials/joint.zip` — практика вместе
- `materials/solo.zip` — самостоятельная
- `materials/homework.zip` — домашнее задание

## Доп. ссылки
| Название | URL |
|---|---|
| Презентация к уроку | https://metalabs-platform.vercel.app/nest/05/ |
| ТЗ домашки онлайн | https://metalabs-platform.vercel.app/view/?l=nest/05&p=homework |
| Шпаргалка | https://metalabs-platform.vercel.app/nest/05/materials/SUMMARY.md |
