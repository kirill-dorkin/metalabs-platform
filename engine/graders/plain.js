// Текст без различий, которых ученик не видит или не может набрать (27.12): на клавиатуре нет «—», «×», «ёлочек» и «°», поэтому
// «10 - 18», "Утро" и «24» засчитываются. Для сравнения вывода с «Проверкой»: HTML и CSS (css.js), JavaScript (engine/js-check.js)
export const plain = (s) => String(s ?? '').replace(/[—–−‑·•]/g, '-').replace(/[×✕хХ]/g, 'x').replace(/[«»“”„]/g, '"').replace(/[’‘]/g, "'").replace(/…/g, '...').replace(/→/g, '->').replace(/°/g, '')
  .replace(/ё/g, 'е').replace(/Ё/g, 'Е').replace(/\s+/g, ' ').trimEnd();
