// Программа замка. Датчики уже есть в файле safe.js:
// entered: набранные цифры, строка; tries: сколько было ошибок,
// hour: который час, hasCard: приложена ли карта директора,
// visitor: имя из поля, coins: сколько монет взяли (null: сейф не открывали)

// ▸ 1
const code = 2580;
const isRight = Number(entered) === code;
// ◂

// ▸ 2
const maxTries = 3;
const isBlocked = tries >= maxTries;
const triesLeft = maxTries - tries;
// ◂

// ▸ 3
const isDay = hour >= 9 && hour < 18;
// ◂

// ▸ 4
let isOpen = isRight && isDay && !isBlocked;
// ◂

// ▸ 5
let isAlarm = isBlocked || (isRight && !isDay);
// ◂

// ▸ 6
isOpen = isOpen || hasCard;
isAlarm = isAlarm && !hasCard;
// ◂

// ▸ 7
const guest = visitor || "Незнакомец";
const taken = coins ?? "?";
const sign = "Привет, " + guest + "! Монет: " + taken;
// ◂
