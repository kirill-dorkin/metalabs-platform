// JavaScript #4 · Домашнее задание · Проверка доступа: решение
const age = 14;
const isPaid = true;
const days = 0;
const role = "helper";
const scoreText = "100";
const bestText = "95";
const email = "";
const gift = 0;

const isAgeOk = age >= 14;
console.log(isAgeOk);

const isActive = isPaid && days > 0;
console.log(isActive);

const byPay = isAgeOk && isActive;
const canWatch = byPay || role === "helper";
console.log(byPay, canWatch);

const isOff = !isActive;
const needPay = isOff && role === "student";
console.log(isOff, needPay);

const isRecord = Number(scoreText) > Number(bestText);
console.log(isRecord);

console.log(email || "почты нет", days + (gift ?? 7));

const percent = Math.round(39 / 49 * 100);
const isDone = percent >= 80;
console.log(percent, isDone, isDone && isActive);

// ОТВЕТЫ
// 1) == сам меняет типы и даёт странные true ("5" == 5, 0 == ""). === сравнивает и значение, и тип.
// 2) || заменяет любое ложное (0, "", null), ?? только null и undefined. Для чисел, где 0 нормальное значение, нужен ??.
// 3) false. Строки сравниваются по буквам: "1" раньше "9", дальше JavaScript не смотрит.

// ── БОНУС ──
console.log("5" == 5, "5" === 5);
const visits = "два";
const isWrong = Number.isNaN(Number(visits));
console.log(isWrong);
