// JavaScript #9 · Самостоятельно · Очередь в кафе — решение
const queue = ["Айдай", "Бекзат"];
console.log(queue.length);

queue.push("Чынара");
console.log(queue.join(", "));

console.log("Обслужен: " + queue.shift());

console.log(queue.length, queue[0]);

queue.unshift("VIP Данияр");
console.log(queue[0]);

console.log(queue.includes("Бекзат"), queue.indexOf("Чынара"));

console.log(queue.at(-1));

console.log(queue.join(" | "));
