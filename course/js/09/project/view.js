// Готовая часть: рисует колесо, очередь и победителей по массивам из script.js и крутит колесо по кнопке
{
  const $ = (id) => document.getElementById(id);
  const colors = ["#d9302c", "#2456d6", "#11734f", "#7a3fc4", "#b8266f", "#a84a06"];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TIME = still ? 0 : 2600;

  // Что уже есть в script.js. Переменной ещё нет: берём пустое
  const list = typeof prizes === "undefined" ? [] : prizes;
  const queue = typeof players === "undefined" ? [] : players;
  const won = typeof winners === "undefined" ? [] : winners;
  const canSpin = typeof spin === "function";
  const canAward = typeof award === "function";

  const point = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return (r * Math.cos(a)).toFixed(1) + " " + (r * Math.sin(a)).toFixed(1); };
  const safe = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;");

  function drawWheel() {
    const n = list.length, part = 360 / n;
    if (!n) {
      let lines = "";
      for (let i = 0; i < 6; i++) lines += `<path d="M0 0L${point(176, i * 60 + 30)}" stroke="#f4f1ff" stroke-width="3"/>`;
      $("disk").innerHTML = `<circle r="176" fill="#cfc8e6"/>${lines}`;
      return;
    }
    $("disk").innerHTML = list.map((prize, i) => {
      const from = part * (i - 0.5), to = part * (i + 0.5), color = colors[i % colors.length];
      const shape = n === 1 ? `<circle r="176" fill="${color}"/>` : `<path d="M0 0L${point(176, from)}A176 176 0 ${part > 180 ? 1 : 0} 1 ${point(176, to)}Z" fill="${color}" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>`;
      const room = (n < 3 ? 220 : 2 * 126 * Math.sin(part * Math.PI / 360)) - 14;
      const size = Math.max(9, Math.min(24, room / (String(prize).length * 0.6)));
      return `${shape}<text transform="rotate(${part * i})" y="-122" font-size="${size.toFixed(1)}">${safe(prize)}</text>`;
    }).join("");
  }

  function drawLists() {
    $("playerList").innerHTML = queue.map((name) => `<li>${safe(name)}</li>`).join("") || '<li class="none">Игроков пока нет</li>';
    $("winnerList").innerHTML = won.map((line) => `<li>${safe(line)}</li>`).join("") || '<li class="none">Пока никто не выиграл</li>';
  }

  const say = (text, big) => { $("result").innerHTML = safe(text) + (big === undefined ? "" : ` <b>${safe(big)}</b>`); };
  const next = () => queue.length ? say("Крутит", queue[0]) : say(canSpin ? "Нажмите «Крутить»" : list.length ? "Колесо пока не крутится" : "На колесе пока нет призов");

  let turned = 0;
  $("spinButton").addEventListener("click", () => {
    const prize = spin(), at = list.indexOf(prize), who = queue[0];
    if (at < 0) { say("Такого приза на колесе нет:", prize); return; }
    // ещё пять кругов и до середины выпавшего сектора
    const goal = -at * 360 / list.length, now = ((turned % 360) + 360) % 360;
    turned += 5 * 360 + ((goal - now) % 360 + 360) % 360;
    $("disk").style.transition = `transform ${TIME}ms cubic-bezier(0.15, 0.75, 0.2, 1)`;
    $("disk").style.transform = `rotate(${turned}deg)`;
    document.body.classList.add("spinning");
    $("spinButton").disabled = true;
    say("Колесо крутится");
    setTimeout(() => {
      document.body.classList.remove("spinning");
      $("spinButton").disabled = false;
      if (canAward) award(prize);
      drawLists();
      say((canAward ? who : "Ваш приз") + ":", prize);
      if (canAward) $("winnerList").firstElementChild.classList.add("fresh");
    }, TIME);
  });

  for (let i = 0; i < 24; i++) $("bulbs").innerHTML += `<circle r="5" transform="translate(${point(187, i * 15)})"/>`;
  $("signLine").textContent = typeof sign === "undefined" ? "" : sign;
  $("spinButton").disabled = !canSpin;
  drawWheel();
  drawLists();
  next();
}
