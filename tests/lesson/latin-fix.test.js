// 16.11: с 16.11 имена только по-русски, а записанные раньше латиницей остались. Русское написание нужно, чтобы узнать
// «похожего ученика» у гостя (server/services/attendance.js). Страница «Имена латиницей» убрана 28.11 (docs/UX.md §5з23).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toRussian } from '../../server/services/latin.js';

test('латиница → русские буквы (предложение, преподаватель проверяет)', () => {
  const cases = {
    'Asanova Alina': 'Асанова Алина',
    'zhumabekov aibek': 'Жумабеков Айбек',
    'Kydyrov Erlan': 'Кыдыров Эрлан',
    'Toktogulova Aiperi': 'Токтогулова Айпери',
    'Shamshiev Chyngyz': 'Шамшиев Чынгыз',
    'Kurmanbek uulu Daniyar': 'Курманбек уулу Данияр',
    'Yusupova Maria': 'Юсупова Мария',
    'Tsoi Viktoriya': 'Цой Виктория',
    'Acaнова Алина': 'Асанова Алина', // латинские двойники в русском слове
  };
  for (const [lat, ru] of Object.entries(cases)) assert.equal(toRussian(lat), ru, lat);
});
