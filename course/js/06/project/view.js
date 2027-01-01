// Готовая часть: пульт. Кнопка вызывает функцию из script.js и показывает вызов и то, что функция вернула
{
  const $ = robot.el;
  const surprises = ["⚽", "🌷", "🧸", "🎧", "🍰"];
  const show = (value) => (typeof value === "string" ? '"' + value + '"' : String(value));
  let waiting = 0, turn = Promise.resolve(), gifts = 0;

  const keys = [...document.querySelectorAll("[data-run]")];
  for (const key of keys) {
    const ready = typeof window[key.dataset.run] === "function";
    key.setAttribute("aria-disabled", !ready);
    if (ready) document.body.dataset.awake = "";
    key.addEventListener("click", () => {
      if (!ready) { $("call").textContent = key.dataset.run + "()"; $("result").textContent = "этой функции ещё нет"; return; }
      if (waiting > 3) return;
      waiting++;
      turn = turn.then(() => press(key)).catch((error) => { $("result").textContent = "ошибка: " + error.message; }).then(() => { waiting--; });
    });
  }

  function argsOf(key) {
    const friend = $("friend").value.trim();
    if (key.dataset.run === "bringGift") return [friend, robot.left(robot.steps)];
    if (key.dataset.run === "party") return friend ? [friend] : [];
    return JSON.parse(key.dataset.args || "[]");
  }

  async function press(key) {
    while (robot.run) await robot.run;
    const name = key.dataset.run, args = argsOf(key);
    if (key.id === "power") robot.steps = 0;
    const result = window[name](...args);
    $("call").textContent = name + "(" + args.map(show).join(", ") + ")";
    $("result").textContent = "вернула " + show(result);
    if (key.id === "power") { robot.draw(); say("Заряжен!"); wave(); }
    while (robot.run) await robot.run;
    if (typeof result === "string") { say(result); while (robot.run) await robot.run; }
    if ($("robot").classList.contains("carry")) give();
  }

  // подарок привезли: он встаёт на полку, а на столике появляется новый
  function give() {
    $("robot").classList.remove("carry");
    $("gift").style.opacity = 1;
    const item = document.createElement("span");
    item.textContent = surprises[gifts++ % surprises.length];
    $("shelf").append(item);
    if ($("shelf").children.length > 5) $("shelf").children[1].remove();
  }

  $("bubble").textContent = "awake" in document.body.dataset ? "Нажмите кнопку на пульте" : "Х-р-р… Команд пока нет";
  if ("awake" in document.body.dataset) $("result").textContent = "Готов к работе";
  robot.draw();
}
