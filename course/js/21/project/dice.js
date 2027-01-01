// Готово заранее: один кубик, число от 1 до 6. Функция без export, она нужна только в этом файле
function roll() {
  return Math.floor(Math.random() * 6) + 1;
}

// ▸ 1
export function throwDice() {
  return [roll(), roll(), roll()];
}
// ◂
