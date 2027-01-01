// Node #1, домашнее задание: проверка по коду (engine/code-check.js), код не выполняется.
// Тип, line и сценарий со словами команд лежат в готовом shop.ts, поэтому команды ищем внутри run
const run = () => c.fn('run');
step(1);
need('функция readJson: readFile и JSON.parse', () => c.fn('readJson').calls(/^readFile/).ok && c.fn('readJson').calls('parse').ok);
need('нет файла: код ENOENT пойман', () => c.fn('readJson').says('ENOENT') && c.fn('readJson').catches());
need('вывод «В каталоге: …, в архиве: …»', () => c.says('В каталоге', 'в архиве'));
need('архив читается из archive.json', () => c.says('archive.json'));
step(2);
need('функция run с командой list', () => run().word('list'));
need('рабочая копия shop.json: copyFile', () => c.calls(/^(copyFile|cp)/, (x) => x.deep().says('shop.json')));
need('run читает товары из shop.json', () => run().says('shop.json') && run().calls(/^(readJson|readFile)/).ok);
step(3);
need('слова из терминала: process.argv', () => c.uses('argv'));
need('слов нет: выполняется готовый сценарий scenario', () => c.nodes().filter((n) => n.text === 'scenario').length > 1);
need('вывод «Нет команды: …»', () => run().says('Нет команды'));
need('код ошибки: process.exitCode = 1', () => c.uses('exitCode'));
step(4);
need('функция writeJson: JSON.stringify и writeFile', () => c.fn('writeJson').calls(/^writeFile/).ok && c.fn('writeJson').calls('stringify').ok);
need('команда price', () => run().word('price'));
need('вывод «… было …, стало …»', () => run().says('было', 'стало'));
need('новый список записан: run вызывает writeJson', () => run().calls('writeJson'));
step(5);
need('вывод «Нет товара …»', () => run().says('Нет товара'));
need('вывод «Цена должна быть больше 0»', () => run().says('Цена должна быть больше 0'));
need('цена «даром» не проходит: это не число (NaN), и сравнение NaN <= 0 даёт false', () => {
  const t = run().roots.map((n) => n.getText()).join('\n');
  // «!price» тоже ловит NaN, а «!product» после find нет
  const not = [...t.matchAll(/!\s*([A-Za-z_]\w*)/g)].filter((m) => !new RegExp('\\b' + m[1] + '\\s*=[^;]*find').test(t));
  return !/<=\s*0\b|<\s*[01]\b/.test(t) || not.length > 0 || /isNaN|isFinite|isInteger|NaN|\.test\(|(\w+)\s*!==\s*\1\b/.test(t);
});
step(6);
need('команда csv', () => run().word('csv'));
need('первая строка файла: id,title,price', () => run().says('id,title,price') || run().word('id', 'title', 'price'));
need('запись в prices.csv', () => run().calls(/^writeFile/, (x) => x.deep().says('prices.csv')));
need('файл прочитан обратно: readFile с prices.csv', () => run().calls(/^readFile/, (x) => x.deep().says('prices.csv')));
