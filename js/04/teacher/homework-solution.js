// JavaScript #4 · Домашнее задание · Проверка доступа — решение
const age = 15;
const isPaid = true;
const daysLeft = 0;
const role = "student";
const attempts = 3;
const maxAttempts = 3;
const email = "";

console.log(age >= 14);
console.log(isPaid && daysLeft > 0);
console.log(attempts < maxAttempts);
console.log(role === "admin");
console.log(role === "admin" || role === "teacher");
const canWatch = age >= 14 && isPaid && daysLeft > 0;
console.log(canWatch);
const isBlocked = !(attempts < maxAttempts);
console.log(isBlocked);
console.log(email || "почта не указана");
console.log(daysLeft ?? 30, daysLeft || 30);
console.log("5" == 5, "5" === 5);

// ОТВЕТЫ
// 1) == тайком приводит типы и даёт странные true ("5" == 5, 0 == ""). === сравнивает честно.
// 2) || заменяет любое ложное (0, "", null…), ?? — только null и undefined. Для чисел, где 0 — нормально, нужен ??.
// 3) Строки сравниваются посимвольно: "1" < "9", дальше не смотрит.
