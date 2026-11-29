# Приложение ученика MetaLabs (Expo)

iOS и Android из одного кода на Expo SDK 58. План и причины: `../docs/PLAN-APP.md`, `../SPEC.md` §7.28.
С сервером приложение говорит по договору `../docs/APP-API.md` (вход по личной ссылке, ключ устройства).

| Что | Где |
|---|---|
| Экраны (каждый файл это экран, Expo Router) | `src/app/`: вход, вкладки «Сегодня», «Тренировка», «Батлы», «Я», игра в батле, страница сайта внутри |
| Упражнения тренировки и батлов | `src/components/exercise.tsx` |
| Связь с сервером | `src/lib/api.ts`, вход `src/lib/session.tsx` |
| Цвета (создаются из `web/app/colors.css`, руками не править) | `src/theme/colors.ts` ← `node scripts/colors.mjs` |
| Значки (из `web/app/logo.svg`) | `assets/images/` ← `node scripts/icons.mjs` |

Команды (из `mobile/`): `npx tsc --noEmit` (типы), `npx expo-doctor` (настройки), `npx expo start` (просмотр в Expo Go),
`npx eas-cli@latest build -p android --profile preview` (тестовая сборка Android в облаке Expo; нужен вход `npx expo login`).
Пакеты ставить только `npx expo install <пакет>`: он подбирает версии под SDK. Папок `ios/` и `android/` нет: их создаёт сборка.
