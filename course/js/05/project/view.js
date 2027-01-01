// Готовая часть: рисует улицу и показывает, что решила ваша программа из script.js
{
  const $ = (id) => document.getElementById(id);
  const city = { cars, walkers, hour, special };
  const hours = [14, 21, 2, 8];
  const colors = ["#3d8bfd", "#f2b134", "#f6f7fb", "#e8604c", "#2fb5a0", "#8f6be8"];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let now = {};

  // Что получилось в переменных. Переменной ещё нет: undefined
  function report() {
    const read = (get) => { try { return get(); } catch { return undefined; } };
    return { color: read(() => color), text: read(() => text), limit: read(() => limit), walk: read(() => walk), lamps: read(() => lamps) };
  }

  function show(result) {
    now = result;
    const names = { red: "красный", yellow: "жёлтый мигает", green: "зелёный" };
    document.body.dataset.hour = city.hour;
    document.body.dataset.lamps = now.lamps || "";
    $("light").dataset.color = now.color || "";
    $("light").setAttribute("aria-label", "Светофор: " + (names[now.color] || "не горит"));
    $("board").textContent = now.text || "";
    $("sign").textContent = now.limit || "";
    $("walkBoard").textContent = now.walk || "";
    $("time").textContent = city.hour + ":00";
    $("cars").textContent = city.cars;
    $("walkers").textContent = city.walkers;
    $("special").setAttribute("aria-pressed", Boolean(city.special));
  }

  // Кнопка поменяла датчики: запускаем script.js заново, с новыми значениями, в чистой невидимой странице
  let frame;
  function run() {
    frame?.remove();
    frame = document.createElement("iframe");
    frame.hidden = true;
    const data = Object.entries(city).map(([name, value]) => "let " + name + " = " + JSON.stringify(value) + ";").join("");
    frame.srcdoc = "<script>" + data + "<\/script><script src='" + $("brain").src.replace(/'/g, "%27") + "'><\/script><script>parent.postMessage((" + report + ")(), '*')<\/script>";
    document.body.append(frame);
  }
  addEventListener("message", (event) => { if (frame && event.source === frame.contentWindow) show(event.data); });

  document.querySelectorAll("[data-of]").forEach((button) => button.addEventListener("click", () => {
    const name = button.dataset.of;
    city[name] = Math.min(10, Math.max(0, city[name] + Number(button.dataset.add)));
    people(); run();
  }));
  $("time").addEventListener("click", () => { city.hour = hours[(hours.indexOf(city.hour) + 1) % hours.length]; run(); });
  $("special").addEventListener("click", () => { city.special = city.special ? "" : "скорая"; people(); run(); });

  // ── улица: машины едут на зелёный, пешеходы идут на красный
  const STOP = 292, GAP = 56, auto = [], men = [];
  const draw = (parent, html) => { const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.innerHTML = html; $(parent).append(g); return g; };
  function addCar(ambulance) {
    const lane = auto.filter((c) => c.lane === 0).length > auto.filter((c) => c.lane === 1).length ? 1 : 0;
    const last = Math.min(STOP + GAP, ...auto.filter((c) => c.lane === lane).map((c) => c.x));
    const paint = ambulance ? "#fff" : colors[auto.length % colors.length];
    const art = `<rect x="-46" y="-13" width="46" height="26" rx="8" fill="${paint}"/><rect x="-17" y="-10" width="8" height="20" rx="3" fill="#1d2433" opacity=".75"/><rect x="-41" y="-9" width="6" height="18" rx="3" fill="#1d2433" opacity=".55"/>`
      + (ambulance ? `<path d="M-26 -7v14M-33 0h14" stroke="#e23b3b" stroke-width="5"/><circle class="siren" cx="-14" cy="-13" r="5" fill="#2f7bf6"/><circle class="siren" cx="-14" cy="13" r="5" fill="#e23b3b"/>` : "");
    auto.push({ lane, ambulance, x: last - GAP, g: draw("carsArt", art), beam: draw("beams", '<path d="M0 -8L60 -20V20L0 8Z" fill="#fff3c4" opacity=".7"/>') });
  }
  function addMan() {
    const i = men.length, up = i % 2, shirt = colors[(i + 3) % colors.length];
    men.push({ up, x: 334 + (i % 3) * 26, y: up ? 234 + (i % 4) * 16 : 66 - (i % 4) * 16, g: draw("walkersArt", `<ellipse rx="12" ry="8" fill="${shirt}"/><circle r="6.5" fill="#5a3b28"/>`) });
  }
  function people() {
    while (men.length < city.walkers) addMan();
    while (men.length > city.walkers) men.pop().g.remove();
    const drop = (i) => { const [c] = auto.splice(i, 1); c.g.remove(); c.beam.remove(); };
    const siren = auto.findIndex((c) => c.ambulance);
    if (siren >= 0 && !city.special) drop(siren);
    while (auto.filter((c) => !c.ambulance).length > city.cars) drop(auto.findLastIndex((c) => !c.ambulance));
    while (auto.filter((c) => !c.ambulance).length < city.cars) addCar(false);
    if (siren < 0 && city.special) addCar(true);
  }

  const onRoad = (m) => m.y > 76 && m.y < 224;
  function step(time) {
    const go = now.color === "green" || now.color === "yellow", busy = men.some(onRoad), speed = now.color === "yellow" ? 1 : 2.2;
    for (const c of auto) {
      const ahead = Math.min(...auto.filter((o) => o !== c && o.lane === c.lane && o.x > c.x).map((o) => o.x - GAP));
      const stop = c.x <= STOP && (!go || busy) ? STOP : Infinity;
      c.x = Math.max(c.x, Math.min(c.x + speed, ahead, stop));
      if (c.x > 660) c.x = Math.min(-10, ...auto.filter((o) => o !== c && o.lane === c.lane).map((o) => o.x - GAP));
    }
    const free = now.color === "red" && !auto.some((c) => c.x > STOP && c.x - 46 < 404);
    for (const m of men) {
      if (free || onRoad(m)) m.y += m.up ? -0.9 : 0.9;
      if (m.y < 20) { m.y = 64; m.up = 0; } else if (m.y > 280) { m.y = 236; m.up = 1; }
    }
    place(time);
    if (!still) requestAnimationFrame(step);
  }
  function place(time) {
    const dark = city.hour === 21 || city.hour === 2;
    for (const c of auto) {
      const at = `translate(${c.x} ${c.lane ? 184 : 116})`;
      c.g.setAttribute("transform", at); c.beam.setAttribute("transform", at); c.beam.style.display = dark ? "" : "none";
      if (c.ambulance) c.g.querySelectorAll(".siren").forEach((s, i) => { s.style.opacity = Math.floor(time / 250) % 2 === i ? 1 : 0.25; });
    }
    for (const m of men) m.g.setAttribute("transform", `translate(${m.x} ${m.y})`);
  }

  people();
  show(report());
  step(0);
}
