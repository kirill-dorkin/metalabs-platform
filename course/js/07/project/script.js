// Программа браслета. Кнопки на странице вызывают ваши функции:
// «Пройтись» вызывает walk и onWalk, «Отдохнуть» onRest, «Спать» sleep

// ▸ 1
let steps = 0;
const walk = (meters) => {
  steps += Math.round(meters / 0.7);
};
// ◂

// ▸ 2
const toKm = (n) => n * 0.7 / 1000;
const toKcal = (n) => Math.round(n * 0.05);
// ◂

// ▸ 3
const goal = 5000;
const progress = () => {
  const percent = Math.round(steps / goal * 100);
  return percent > 100 ? 100 : percent;
};
// ◂

// ▸ 4
const kind = (percent) => "Уже " + percent + "%, супер!";
const coach = (style) => style(progress());
const onWalk = () => coach(kind);
// ◂

// ▸ 5
const strict = (percent) => "Всего " + percent + "%? Подъём!";
const onRest = () => coach(strict);
// ◂

// ▸ 6
let best = 0;
const sleep = () => {
  const today = steps;
  if (today > best) {
    best = today;
  }
  steps = 0;
};
// ◂
