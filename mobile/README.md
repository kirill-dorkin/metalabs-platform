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

## Собрать и выложить в магазины (для тех, кто собирает приложение)

Нужно: Node.js 20 или новее, аккаунт [Expo](https://expo.dev), для магазинов — аккаунт разработчика Apple (App Store) и Google Play.
Папок `ios/` и `android/` нет и не нужно: сборка идёт в облаке Expo (EAS). Всё приложение — папка `mobile/`, остальной репозиторий для сборки не нужен.

1. Скачать и поставить пакеты:
   ```bash
   git clone https://github.com/kirill-dorkin/metalabs-platform.git
   cd metalabs-platform/mobile
   npm ci
   ```
2. Привязать проект к своему аккаунту Expo. Сейчас в `app.json` записан проект владельца (`"owner": "kirillmorfi"`, `extra.eas.projectId`).
   Либо владелец приглашает вас в проект `@kirillmorfi/metalabs` на expo.dev, и ничего менять не нужно; либо удалите в `app.json`
   строку `"owner"` и блок `extra.eas`, затем:
   ```bash
   npx eas-cli@latest login
   npx eas-cli@latest init
   ```
3. Проверка перед сборкой (обе должны пройти без ошибок): `npx tsc --noEmit` и `npx expo-doctor`.
4. Тестовая сборка Android (файл `.apk`, ставится на телефон по ссылке): `npx eas-cli@latest build -p android --profile preview`.
5. Сборки для магазинов и отправка:
   ```bash
   npx eas-cli@latest build -p android --profile production
   npx eas-cli@latest build -p ios --profile production
   npx eas-cli@latest submit -p android
   npx eas-cli@latest submit -p ios
   ```
   Для iPhone EAS попросит войти в аккаунт Apple Developer и сам создаст сертификаты. Номер версии сборки растёт сам (`eas.json`, `autoIncrement`).

Что знать:
- **Адрес сайта.** Приложение открывает кабинет ученика с `https://metalabs-platform.vercel.app` (`src/lib/api.ts`). Вход учеников, уроки, задания —
  страницы сайта: их изменения видны в приложении сразу, новая сборка для этого не нужна. Новая сборка нужна только при изменении папки `mobile/`.
- **Идентификатор приложения** `kg.metalabs` (iOS `bundleIdentifier`, Android `package` в `app.json`). После первой публикации его не менять.
- **Уведомления на телефон.** iPhone: EAS настроит ключ уведомлений сам при сборке. Android: нужен проект Firebase и файл `google-services.json`
  (`expo.android.googleServicesFile` в `app.json`); без него приложение работает, только не приходят уведомления.
  Ключ проекта Expo для уведомлений берётся из `extra.eas.projectId`: при переносе проекта на свой аккаунт уведомления пойдут через ваш проект.
- **Тексты для магазинов, анкеты о данных и черновик политики конфиденциальности:** `../docs/STORE.md`. Магазины требуют адрес страницы политики.
- Значки и заставка уже лежат в `assets/images/`; цвета — в `src/theme/colors.ts`.
