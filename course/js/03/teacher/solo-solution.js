// JavaScript #3 · Самостоятельно · Тренировка в цифрах — решение

// ШАГ 1
const totalSeconds = 4385;
const minutes = Math.floor(totalSeconds / 60);
const seconds = totalSeconds % 60;
console.log(minutes + " мин " + seconds + " сек");

// ШАГ 2
const hours = Math.floor(minutes / 60);
const restMinutes = minutes % 60;
console.log(hours + " ч " + restMinutes + " мин " + seconds + " сек");

// ШАГ 3
const calories = Math.round(minutes * 9.5);
console.log(calories);

// ШАГ 4
const run1 = 5.2;
const run2 = 4.8;
const run3 = 6.1;
const average = (run1 + run2 + run3) / 3;
console.log(average.toFixed(1));

// ШАГ 5
console.log(Math.max(run1, run2, run3), Math.min(run1, run2, run3));

// ШАГ 6
let steps = 0;
steps += 7400;
steps += 8200;
steps += 6900;
console.log(steps);

// ШАГ 7
console.log(Math.floor(steps / 1000) + " тыс. и ещё " + steps % 1000);

// ШАГ 8
const pulse = parseInt("72 bpm");
console.log(pulse + 10);
