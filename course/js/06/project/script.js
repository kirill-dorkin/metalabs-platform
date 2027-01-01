// Команды для робота: каждая функция это кнопка на пульте.
// Готовые команды из файла robot.js:
// say(текст) говорит, wave() машет, go(сторона, шаги) едет,
// hop(высота) прыгает, take() берёт подарок, spin() кружится, confetti()

// ▸ 1
function hello() {
  wave();
  say("Привет! Я робот Чип");
}
// ◂

// ▸ 2
function walk(side, steps) {
  say("Еду " + side + ", шагов: " + steps);
  go(side, steps);
}
// ◂

// ▸ 3
function getCharge(steps) {
  return 100 - steps * 5;
}
// ◂

// ▸ 4
function jump(height = 1) {
  hop(height);
  return "Высота: " + height * 30 + " см";
}
// ◂

// ▸ 5
function bringGift(friend, charge) {
  if (!friend) {
    return "Кому подарок?";
  }
  if (charge < 50) {
    return "Сначала зарядите меня";
  }
  walk("вправо", 5);
  take();
  walk("влево", 5);
  return friend + ", это вам!";
}
// ◂

// ▸ 6
function party(friend = "друзья") {
  hello();
  jump();
  jump(3);
  spin();
  confetti();
  return "С праздником, " + friend + "!";
}
// ◂
