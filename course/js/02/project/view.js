// Готовая часть: берёт переменные из script.js и рисует их. Переменной ещё нет: место остаётся пустым.
// Имена id не совпадают с переменными: иначе typeof нашёл бы сам элемент страницы
{
  const el = (id) => document.getElementById(id);
  const has = {
    player: typeof playerName !== "undefined" && typeof playerNumber !== "undefined",
    health: typeof isCaptain !== "undefined" && typeof isHurt !== "undefined",
    power: typeof power !== "undefined",
  };

  if (has.player) {
    el("name").textContent = playerName;
    el("shirtNumber").textContent = playerNumber;
    document.body.classList.add("alive");
  }

  if (has.health) {
    el("captain").textContent = isCaptain ? "Капитан" : "Игрок";
    el("health").textContent = isHurt ? "Травма: " + injury : "Здоров";
    el("health").className = isHurt ? "bad" : "good";
    if (isCaptain) document.body.classList.add("captain");
  }

  if (has.power) {
    const isNumber = typeof power === "number", quote = isNumber ? "" : '"';
    const good = isNumber && power >= 0 && power <= 100;
    el("bigPower").textContent = power;
    el("attackBar").style.width = Math.min(attack * 2, 100) + "%";
    el("defenseBar").style.width = Math.min(defense * 2, 100) + "%";
    el("left").textContent = quote + attack + quote;
    el("right").textContent = quote + defense + quote;
    el("total").textContent = "= " + quote + power + quote;
    el("note").textContent = isNumber ? "Плюс сложил числа" : "Плюс склеил строки";
    el("sum").dataset.type = typeof power;
    // больше 80 золото, больше 60 серебро, меньше бронза; не сосчиталось: карточка красная
    el("card").dataset.look = !good ? "broken" : power >= 80 ? "gold" : power >= 60 ? "silver" : "bronze";
  }

  if (typeof powerType !== "undefined") el("sensor").dataset.type = powerType;
  if (typeof call !== "undefined") { el("screen").textContent = call; el("screen").classList.add("on"); }
  if (typeof offer !== "undefined") { el("message").textContent = offer; el("mail").classList.add("on"); }
}
