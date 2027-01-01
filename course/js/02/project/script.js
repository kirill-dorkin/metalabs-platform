// Ваш футболист. Файл view.js берёт эти переменные
// и рисует карточку, табло, датчик типа и письмо из клуба

// ▸ 1
const playerName = "Айбек Муратов";
const playerNumber = 10;
// ◂

// ▸ 2
const isCaptain = true;
const injury = null;
const isHurt = Boolean(injury);
// ◂

// ▸ 3
const attack = "45";
const defense = "42";
let power = attack + defense;
// ◂

// ▸ 4
let powerType = typeof power;
// ◂

// ▸ 5
power = Number(attack) + Number(defense);
powerType = typeof power;
// ◂

// ▸ 6
const call = "Под номером " + playerNumber + " играет " + playerName + "!";
// ◂

// ▸ 7
const price = power * 2;
const offer = "Даём " + price + " млн сом за игрока номер " + playerNumber;
// ◂
