// Готовая часть: рисует парк и экран браслета, а кнопки вызывают ваши функции из script.js
{
  const $ = (id) => document.getElementById(id);
  const main = document.querySelector("main");
  // Функции или переменной ещё нет: undefined, страница не ломается
  const read = (get) => { try { return get(); } catch { return undefined; } };
  const has = (get) => typeof read(get) === "function";
  const nice = (n) => (typeof n === "number" ? n.toLocaleString("ru-RU") : n);
  let day = 1, way = 0, timer, cheered = false;

  function unit(n) {
    const last = n % 10, two = n % 100;
    if (last === 1 && two !== 11) return "шаг";
    return last > 1 && last < 5 && (two < 12 || two > 14) ? "шага" : "шагов";
  }

  function draw() {
    const count = read(() => steps), on = count !== undefined, target = read(() => goal);
    const percent = has(() => progress) ? read(() => progress()) : undefined;
    $("screen").classList.toggle("on", on);
    $("day").textContent = on ? "День " + day : "";
    $("goalText").textContent = target ? "Цель " + nice(target) : "";
    $("stepsText").textContent = on ? nice(count) : "Выключен";
    $("unit").textContent = on ? unit(count) : "";
    $("km").textContent = has(() => toKm) ? nice(Math.round(toKm(count) * 10) / 10) : "";
    $("kcal").textContent = has(() => toKcal) ? nice(toKcal(count)) : "";
    $("bestText").textContent = read(() => best) === undefined ? "" : nice(read(() => best));
    $("ring").parentNode.classList.toggle("on", percent !== undefined);
    $("ring").style.strokeDasharray = (percent || 0) + " 200";
    $("ring").style.opacity = percent ? 1 : 0;
    if (percent >= 100 && !cheered) party();
    cheered = percent >= 100;
  }

  // Человек идёт, сидит или спит, потом снова просто стоит
  function scene(name, ms, then) {
    clearTimeout(timer);
    main.dataset.scene = name;
    if (ms) timer = setTimeout(() => { main.dataset.scene = ""; then?.(); }, ms);
  }
  const say = (text, mood) => { $("note").textContent = text ?? ""; $("note").dataset.mood = mood; };

  $("walkButton").addEventListener("click", () => {
    walk(700);
    way++;
    main.style.setProperty("--way", way);
    scene("walk", 1500);
    draw();
    say(has(() => onWalk) ? onWalk() : "", "kind");
  });
  $("restButton").addEventListener("click", () => { scene("rest"); say(onRest(), "strict"); });
  $("sleepButton").addEventListener("click", () => {
    sleep();
    day++;
    scene("night", 1800);
    draw();
    say("");
  });

  $("walkButton").disabled = !has(() => walk);
  $("restButton").disabled = !has(() => onRest);
  $("sleepButton").disabled = !has(() => sleep);

  function party() {
    const colors = ["#ffd34d", "#ff5f45", "#39c6b4", "#ffffff", "#7f8cff"];
    $("confetti").innerHTML = Array.from({ length: 46 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${colors[i % 5]};animation-delay:${(i % 9) * 0.09}s;--turn:${i % 2 ? 540 : -400}deg"></i>`).join("");
    setTimeout(() => { $("confetti").innerHTML = ""; }, 3200);
  }

  draw();
}
