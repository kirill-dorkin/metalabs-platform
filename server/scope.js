// Область видимости запроса (23.11, docs/TZ.md §1): учитель видит только свои группы. Ставится один раз на запрос кабинета
// (server/api.js после входа); groups.list / groups.find её соблюдают, поэтому всё, что построено поверх групп
// (обзор, дела, ученики, аналитика, карточка ученика), ограничено само. Вне запроса кабинета (ученики, трансляция) области нет — видно всё.
import { AsyncLocalStorage } from 'node:async_hooks';

const als = new AsyncLocalStorage();
export const run = (ctx, fn) => als.run(ctx, fn);
// null — без ограничений (владелец, руководитель, запросы учеников)
export const groupIds = () => als.getStore()?.groupIds ?? null;
export const allowed = (id) => { const s = groupIds(); return !s || s.has(String(id)); };
