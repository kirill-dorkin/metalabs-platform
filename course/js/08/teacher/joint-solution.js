// JavaScript #8 · Вместе · Поиск по меню — решение
const menu = "Капучино, Латте, Американо, Раф, Какао";
const query = "  ЛАТ  ";
console.log(menu.length);

console.log(menu[0], menu.at(-1));

const clean = query.trim().toLowerCase();
console.log(clean);

console.log(menu.toLowerCase().includes(clean));

const pos = menu.toLowerCase().indexOf(clean);
console.log(pos);

const word = menu.slice(pos, pos + 5);
console.log(word);

console.log(menu.replace("Раф", "Флэт уайт"));

console.log(`Нашли: ${word} (позиция ${pos})`);

console.log(menu.split(", ").length);
