// Задачи на код только для тестирований курса (SPEC.md §7.25). Своих банков у них нет: в полные тесты разделов они не идут.
// 28.11: в банке JavaScript не было ни одной задачи только на уроки 1–11 (обе близкие задачи требуют урока 13), а «Тестирование 3.
// JavaScript, уроки 1–12» по правилу Кирилла — 30 вопросов и 2 задания. Здесь задачи на эти уроки.
// Формат задачи — как в банках (engine/practice.js, режим js): критерий { run } — выражение после кода ученика в песочнице.
// lessons: уроки, к которым задача относится (задача идёт в тестирование, только когда все они пройдены);
// skills: навык курса у каждого критерия (как courses/<курс>/exam-skills.json для банков); solution: эталон, видит только учитель.

const GUESTS = "const guests = ['  айжан ', 'БЕКЗАТ', 'нурлан', 'айжан'];";
const PRODUCTS = `const products = [
  { name: 'Ручка', price: 30, stock: 120 },
  { name: 'Тетрадь', price: 45, stock: 0 },
  { name: 'Рюкзак', price: 1800, stock: 7 },
];`;

export const LESSON_TASKS = [
  {
    id: 'l1-delivery', type: 'code', mode: 'js', title: 'Доставка из кафе', lessons: ['js/03', 'js/05', 'js/06'],
    text: `Напишите три функции для заказа с доставкой. Сумма заказа — число в сомах.
1. \`deliveryPrice(sum)\`: цена доставки. Заказ от 1000 сом — 0, от 500 до 999 — 100, меньше 500 — 200.
2. \`toPay(sum, isStudent)\`: к оплате, сумма + доставка. Студенту скидка 10% на сумму (не на доставку), доставка считается по сумме до скидки, итог округлён до целого.
3. \`status(minutes)\`: «скоро», если меньше 15 минут; «в пути» — от 15 до 44; «задерживается» — 45 и больше.`,
    starter: `// 1. deliveryPrice(sum)

// 2. toPay(sum, isStudent)

// 3. status(minutes)
`,
    checks: [
      { id: 'free', label: 'deliveryPrice: от 1000 сом — 0', run: 'deliveryPrice(1000) === 0 && deliveryPrice(2500) === 0', skill: 'js.if' },
      { id: 'mid', label: 'deliveryPrice: от 500 до 999 — 100, меньше 500 — 200', run: 'deliveryPrice(500) === 100 && deliveryPrice(999) === 100 && deliveryPrice(499) === 200 && deliveryPrice(0) === 200', skill: 'js.elseif' },
      { id: 'pay', label: 'toPay(600, false) → 700, toPay(1000, false) → 1000', run: 'toPay(600, false) === 700 && toPay(1000, false) === 1000 && toPay(100, false) === 300', skill: 'js.return' },
      { id: 'student', label: 'Студенту скидка 10% на сумму: toPay(600, true) → 640, toPay(999, true) → 999', run: 'toPay(600, true) === 640 && toPay(999, true) === 999 && toPay(1500, true) === 1350', skill: 'js.math' },
      { id: 'status', label: 'status(5) → «скоро», status(15) и status(44) → «в пути», status(45) → «задерживается»', run: "status(5) === 'скоро' && status(14) === 'скоро' && status(15) === 'в пути' && status(44) === 'в пути' && status(45) === 'задерживается'", skill: 'js.elseif' },
    ],
    solution: `function deliveryPrice(sum) {
  if (sum >= 1000) return 0;
  if (sum >= 500) return 100;
  return 200;
}

function toPay(sum, isStudent) {
  const goods = isStudent ? sum * 0.9 : sum;
  return Math.round(goods + deliveryPrice(sum));
}

function status(minutes) {
  if (minutes < 15) return 'скоро';
  if (minutes < 45) return 'в пути';
  return 'задерживается';
}
`,
  },
  {
    id: 'l2-guests', type: 'code', mode: 'js', title: 'Список гостей', lessons: ['js/08', 'js/09', 'js/10'],
    text: `Приведите в порядок список гостей. Массив \`guests\` уже есть: имена записаны как попало.
1. \`cleanName(name)\`: имя без пробелов по краям, первая буква заглавная, остальные строчные. \`'  айжан '\` → \`'Айжан'\`.
2. \`countLong(list, min)\`: сколько имён (после \`cleanName\`) длиннее \`min\` букв.
3. \`unique(list)\`: новый массив очищенных имён без повторов, в порядке появления. \`guests\` не меняется.
4. \`badge(name, n)\`: строка «Гость №3: Айжан» (шаблонная строка).`,
    starter: `${GUESTS}

// 1. cleanName(name)

// 2. countLong(list, min)

// 3. unique(list)

// 4. badge(name, n)
`,
    checks: [
      { id: 'clean', label: "cleanName('  айжан ') → 'Айжан', cleanName('БЕКЗАТ') → 'Бекзат'", run: "cleanName('  айжан ') === 'Айжан' && cleanName('БЕКЗАТ') === 'Бекзат' && cleanName('н') === 'Н'", skill: 'js.string.methods' },
      { id: 'long', label: 'countLong(guests, 5) → 2, для пустого списка — 0', run: 'countLong(guests, 5) === 2 && countLong(guests, 4) === 4 && countLong([], 3) === 0', skill: 'js.for.of' },
      { id: 'unique', label: "unique(guests) → ['Айжан', 'Бекзат', 'Нурлан']", run: "__same(unique(guests), ['Айжан', 'Бекзат', 'Нурлан']) && __same(unique([]), [])", skill: 'js.array.search' },
      { id: 'badge', label: "badge('Айжан', 3) → «Гость №3: Айжан»", run: "badge('Айжан', 3) === 'Гость №3: Айжан'", skill: 'js.template' },
      { id: 'pure', label: 'Массив guests не меняется', run: "typeof unique === 'function' && __pure(guests, () => unique(guests), () => countLong(guests, 5))", skill: 'js.array.mutate' },
    ],
    solution: `${GUESTS}

function cleanName(name) {
  const s = name.trim();
  return s.slice(0, 1).toUpperCase() + s.slice(1).toLowerCase();
}

function countLong(list, min) {
  let count = 0;
  for (const name of list) {
    if (cleanName(name).length > min) count++;
  }
  return count;
}

function unique(list) {
  const result = [];
  for (const name of list) {
    const clean = cleanName(name);
    if (!result.includes(clean)) result.push(clean);
  }
  return result;
}

function badge(name, n) {
  return \`Гость №\${n}: \${name}\`;
}
`,
  },
  {
    id: 'l3-stock', type: 'code', mode: 'js', title: 'Склад магазина', lessons: ['js/10', 'js/11'],
    text: `Посчитайте склад магазина канцтоваров. Массив \`products\` уже есть: товар — объект \`{ name, price, stock }\`.
1. \`inStock(list)\`: массив названий товаров, которые есть на складе (\`stock\` больше 0).
2. \`stockValue(list)\`: сколько стоит весь склад, сумма price × stock. Для пустого списка — 0.
3. \`findByName(list, name)\`: объект товара с таким названием или \`null\`, если такого нет.
4. \`restock(product, n)\`: увеличивает \`stock\` товара на \`n\` и возвращает новое количество.`,
    starter: `${PRODUCTS}

// 1. inStock(list)

// 2. stockValue(list)

// 3. findByName(list, name)

// 4. restock(product, n)
`,
    checks: [
      { id: 'in', label: "inStock(products) → ['Ручка', 'Рюкзак']", run: "__same(inStock(products), ['Ручка', 'Рюкзак']) && __same(inStock([]), [])", skill: 'js.object.list' },
      { id: 'value', label: 'stockValue(products) → 16200, для пустого списка — 0', run: 'stockValue(products) === 16200 && stockValue([]) === 0', skill: 'js.for.array' },
      { id: 'find', label: "findByName(products, 'Рюкзак') → объект рюкзака, 'Чай' → null", run: "findByName(products, 'Рюкзак') === products[2] && findByName(products, 'Чай') === null", skill: 'js.object' },
      { id: 'restock', label: 'restock(товар, 3) прибавляет 3 к stock этого товара и возвращает новое количество', run: "(() => { const p = { name: 'x', price: 1, stock: 2 }; return restock(p, 3) === 5 && p.stock === 5; })()", skill: 'js.object.method' },
    ],
    solution: `${PRODUCTS}

function inStock(list) {
  const names = [];
  for (const p of list) {
    if (p.stock > 0) names.push(p.name);
  }
  return names;
}

function stockValue(list) {
  let total = 0;
  for (const p of list) total += p.price * p.stock;
  return total;
}

function findByName(list, name) {
  for (const p of list) {
    if (p.name === name) return p;
  }
  return null;
}

function restock(product, n) {
  product.stock += n;
  return product.stock;
}
`,
  },
];
