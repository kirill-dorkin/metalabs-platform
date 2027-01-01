// Программа логотипа. Данные уже есть в файле field.js:
// typed: имя, как его набрали в поле, craft: что открываем.
// Готовый view.js берёт ваши переменные и рисует улицу

// ▸ 1
const clean = typed.trim();
const brand = clean.toUpperCase();
// ◂

// ▸ 2
const first = brand[0];
const last = brand.at(-1);
// ◂

// ▸ 3
const middle = Math.ceil(brand.length / 2);
const left = brand.slice(0, middle);
const right = brand.slice(middle);
// ◂

// ▸ 4
let sign = "star";
if (brand.includes("АЙ")) {
  sign = "moon";
} else if (brand.startsWith("НУР")) {
  sign = "sun";
}
// ◂

// ▸ 5
const site = clean.toLowerCase().replaceAll(" ", "-");
const address = site + ".kg";
// ◂

// ▸ 6
const news = `Открылась ${craft} ${brand}`;
const sale = `Скидка ${brand.length * 5}% для тёзок`;
// ◂
