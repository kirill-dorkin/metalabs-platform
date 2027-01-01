// Программа колеса призов. Страницу рисует готовый файл view.js:
// он берёт отсюда ваши массивы и вызывает функции spin и award

// ▸ 1
const prizes = ["Кружка", "Пицца", "Билет в кино"];
// ◂

// ▸ 2
prizes.push("Наушники");
prizes.unshift("Стикеры");
// ◂

// ▸ 3
const place = prizes.indexOf("Кружка");
prizes[place] = "Футболка";
// ◂

// ▸ 4
const sign = "Сегодня: " + prizes.join(", ");
// ◂

// ▸ 5
function spin() {
  const number = Math.floor(Math.random() * prizes.length);
  return prizes[number];
}
// ◂

// ▸ 6
const players = "Айбек, Алина, Данияр, Сезим".split(", ");
// ◂

// ▸ 7
const winners = [];
function award(prize) {
  const name = players.shift();
  players.push(name);
  winners.unshift(name + ": " + prize);
  if (winners.length > 5) {
    winners.pop();
  }
}
// ◂
