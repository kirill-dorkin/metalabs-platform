// JavaScript #8 · Самостоятельно · Имя и телефон — решение
const rawName = "  айДАй  ";
const rawPhone = "0555 12-34-56";

const trimmed = rawName.trim();
console.log(trimmed);

const name = trimmed[0].toUpperCase() + trimmed.slice(1).toLowerCase();
console.log(name);

console.log(name.length);

const digits = rawPhone.replaceAll(" ", "").replaceAll("-", "");
console.log(digits);

console.log(digits.startsWith("0"));

const intl = "+996" + digits.slice(1);
console.log(intl);

console.log(digits.slice(0, 4) + "***" + digits.slice(-2));

console.log(`${name}: ${intl}`);
