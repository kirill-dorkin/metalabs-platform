// Профиль героя. Здесь вся программа игры, а рисует готовый view.js:
// кнопка «+» вызывает train, кнопка в лавке вызывает buy,
// «В бой» сравнивает getPower() с силой дракона

// ▸ 1
const hero = {
  name: "Айсулуу",
  level: 1,
  coins: 300,
};
// ◂

// ▸ 2
hero.stats = { health: 50, attack: 40, defense: 20 };
// ◂

// ▸ 3
const train = (stat) => {
  if (hero.coins >= 50) {
    hero.coins -= 50;
    hero.stats[stat] += 10;
  }
};
// ◂

// ▸ 4
const shop = [
  { name: "Меч", stat: "attack", bonus: 40, price: 120 },
  { name: "Щит", stat: "defense", bonus: 30, price: 90 },
];
// ◂

// ▸ 5
hero.bag = [];
const buy = (item) => {
  if (hero.coins >= item.price) {
    hero.coins -= item.price;
    hero.stats[item.stat] += item.bonus;
    hero.bag.push(item.name);
  }
};
// ◂

// ▸ 6
const getPower = () => {
  let power = 0;
  for (const key in hero.stats) {
    power += hero.stats[key];
  }
  return power;
};
// ◂
