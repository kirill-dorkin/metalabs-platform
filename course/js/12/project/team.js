// Команда «Барс»: имя, номер на майке и голы за сезон. Впишите сюда своих друзей
const players = [
  { name: "Нурбек", number: 1, goals: 0 },
  { name: "Айзада", number: 2, goals: 0 },
  { name: "Данияр", number: 4, goals: 1 },
  { name: "Азамат", number: 5, goals: 0 },
  { name: "Мээрим", number: 3, goals: 2 },
  { name: "Тимур", number: 8, goals: 3 },
  { name: "Айбек", number: 10, goals: 6 },
  { name: "Бакыт", number: 6, goals: 0 },
  { name: "Жибек", number: 7, goals: 4 },
  { name: "Эмир", number: 9, goals: 9 },
  { name: "Санжар", number: 11, goals: 5 },
];

// Готовые функции: выводят игрока на поле и дают ему кубок. Рисует всё это view.js
const field = [];
const cups = [];
function putOnField(player) {
  field.push(player);
}
function giveCup(player) {
  cups.push(player);
}
