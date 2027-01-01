// Готовая часть: рисует стадион и показывает, что посчитала ваша программа из script.js
{
  const $ = (id) => document.getElementById(id);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Места на поле в процентах: вратарь, четыре защитника, три полузащитника, три нападающих
  const places = [[50, 91], [13, 74], [38, 77], [62, 77], [87, 74], [20, 54], [50, 57], [80, 54], [20, 33], [50, 37], [80, 33]];
  const SHIRT = '<svg viewBox="0 0 58 52" aria-hidden="true"><path d="M20 3L5 11L1 25L12 28L14 22V49H44V22L46 28L57 25L53 11L38 3Q29 12 20 3Z"/></svg>';

  // Что получилось в переменных. Переменной ещё нет: undefined
  function report() {
    const read = (get) => { try { return get(); } catch { return undefined; } };
    const list = (get) => { const value = read(get); return Array.isArray(value) ? value : undefined; };
    return { field: list(() => field), numbers: list(() => numbers), names: list(() => names), scorers: list(() => scorers), total: read(() => total), cups: list(() => cups) };
  }

  const has = (list, player) => Boolean(list) && list.some((one) => one && one.number === player.number);

  places.forEach(([x, y]) => {
    const spot = document.createElement("div");
    spot.className = "spot";
    spot.style.left = x + "%";
    spot.style.top = y + "%";
    $("players").append(spot);
  });
  const spots = [...$("players").children];

  function addPlayer(spot, i) {
    const button = document.createElement("button");
    button.className = i ? "player" : "player keeper";
    button.style.animationDelay = i * 0.06 + "s";
    button.innerHTML = SHIRT + '<span class="number"></span><span class="name"></span><span class="balls"></span>';
    button.addEventListener("click", () => kick(i, button));
    spot.append(button);
  }

  function put(id, value) {
    const text = value === undefined ? "" : String(value);
    if ($(id).textContent === text) return;
    $(id).textContent = text;
    $(id).classList.remove("bump");
    void $(id).offsetWidth;
    $(id).classList.add("bump");
  }

  function show(now) {
    spots.forEach((spot, i) => {
      const player = players[i], here = Boolean(player) && has(now.field, player);
      if (!here) return spot.replaceChildren();
      if (!spot.firstChild) addPlayer(spot, i);
      const button = spot.firstChild, number = now.numbers?.[i] ?? "", name = now.names?.[i] ?? "";
      const balls = has(now.scorers, player) ? "⚽ " + player.goals : "", cup = has(now.cups, player);
      button.querySelector(".number").textContent = number;
      button.querySelector(".name").textContent = name;
      button.querySelector(".balls").textContent = balls;
      if (cup !== Boolean(button.querySelector(".cup"))) {
        if (cup) button.insertAdjacentHTML("beforeend", '<span class="cup">🏆</span>'); else button.querySelector(".cup").remove();
      }
      button.setAttribute("aria-label", ("Игрок " + number + " " + name).trim() + (balls ? ", голов: " + player.goals : "") + (cup ? ", с кубком" : "") + ". Забить гол");
    });
    put("boardField", now.field?.length || undefined);
    put("boardScorers", now.scorers?.length);
    put("boardGoals", now.total);
  }

  // Забили гол: запускаем script.js заново, с новыми числами, в чистой невидимой странице
  let frame;
  function run() {
    frame?.remove();
    frame = document.createElement("iframe");
    frame.hidden = true;
    const data = "const players = " + JSON.stringify(players).replace(/</g, "\\u003c") + "; const field = []; const cups = []; " + putOnField + giveCup;
    frame.srcdoc = "<script>" + data + "<\/script><script src='" + $("brain").src.replace(/'/g, "%27") + "'><\/script><script>parent.postMessage((" + report + ")(), '*')<\/script>";
    document.body.append(frame);
  }
  addEventListener("message", (event) => { if (frame && event.source === frame.contentWindow) show(event.data); });

  // Удар: мяч летит от игрока в ворота
  let cheer;
  function kick(i, button) {
    const stadium = $("stadium"), all = stadium.getBoundingClientRect(), from = button.getBoundingClientRect();
    const ball = document.createElement("span");
    ball.className = "ball";
    ball.textContent = "⚽";
    ball.style.left = all.width / 2 + (i % 3 - 1) * 34 + "px";
    ball.style.top = "44px";
    stadium.append(ball);
    const dx = from.left + from.width / 2 - all.left - parseFloat(ball.style.left), dy = from.top + 30 - all.top - 44;
    if (!still) ball.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "rotate(540deg) scale(0.8)" }], { duration: 450, easing: "cubic-bezier(0.3, 0.6, 0.5, 1)" });
    setTimeout(() => {
      players[i].goals++;
      const who = button.querySelector(".number").textContent;
      $("news").textContent = who ? "Гол! Забил номер " + who + "." : "Гол! Но кто забил, пока неизвестно: майки без номеров.";
      stadium.classList.remove("scored");
      void stadium.offsetWidth;
      stadium.classList.add("scored");
      clearTimeout(cheer);
      cheer = setTimeout(() => stadium.classList.remove("scored"), 1100);
      run();
    }, still ? 0 : 450);
    setTimeout(() => ball.remove(), 1100);
  }

  const first = report();
  show(first);
  $("news").textContent = first.field?.length ? "Нажмите на игрока: он забьёт гол." : "Поле ждёт команду.";
}
