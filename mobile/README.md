# Приложение ученика MetaLabs (Expo)

iOS и Android из одного кода на Expo SDK 58. План и причины: `../docs/PLAN-APP.md`, `../SPEC.md` §7.28.
С 08.12 приложение это кабинет ученика с сайта (`/me/`) на весь экран, своё у него только уведомления и напоминания (`../SPEC.md` §7.29).
Ключ устройства для уведомлений по договору `../docs/APP-API.md`. Подробно: `../docs/code/12-prilozhenie.md`.

| Что | Где |
|---|---|
| Экран (Expo Router) | `src/app/index.tsx`: кабинет с сайта, уведомления, «нет связи» |
| Связь с сервером | `src/lib/api.ts`, вход `src/lib/session.tsx` |
| Цвета (создаются из `web/app/colors.css`, руками не править) | `src/theme/colors.ts` ← `node scripts/colors.mjs` |
| Значки (из `web/app/logo.svg`) | `assets/images/` ← `node scripts/icons.mjs` |

Команды (из `mobile/`): `npx tsc --noEmit` (типы), `npx expo-doctor` (настройки), `npx expo start` (просмотр в Expo Go),
`npx eas-cli@latest build -p android --profile preview` (тестовая сборка Android в облаке Expo; вход в Expo на ноутбуке есть, проект `@kirillmorfi/metalabs`).
Пакеты ставить только `npx expo install <пакет>`: он подбирает версии под SDK. Папок `ios/` и `android/` нет: их создаёт сборка.

## Посмотреть на своём телефоне до магазинов (Expo Go)

1. На телефон: приложение **Expo Go** (App Store / Google Play), телефон и ноутбук в одной сети Wi-Fi.
2. Без `EXPO_PUBLIC_SITE` приложение открывает сайт школы. Чтобы смотреть изменения до выкладки: локальный сервер платформы (`npm run build`, потом `node server/dev.mjs`, порт 3300).
3. Из `mobile/`: `EXPO_PUBLIC_SITE=http://<адрес ноутбука в Wi-Fi>:3300 npx expo start` — появится QR-код.
   Адрес ноутбука: `ipconfig getifaddr en0`.
4. iPhone: QR камерой; Android: QR в Expo Go. Войти кодом ученика (карточка ученика в кабинете преподавателя, «Код»).
Если телефон застрял на заставке, а в окне Expo ошибка `ENOENT … codesigning`: остановить (Ctrl+C) и запустить ещё раз (08.12: два первых запроса телефона одновременно).
В Expo Go не приходят настоящие уведомления (только в сборке из облака Expo), остальное работает.
