import { Controller, Get, Header } from "@nestjs/common";
import { CAFE } from "../hall/hall";

// зал кафе: http://localhost:3000. Страница спрашивает тот же сервер: /tables, /bookings и /cake
const PAGE = `<!doctype html>
<html lang="ru">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${CAFE}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; font: 17px/1.45 system-ui, sans-serif; color: #fff3e2; background: #33211c; }
  header { position: relative; height: 250px; padding: 30px 20px 0; text-align: center; background: linear-gradient(#27365f, #8a4f74 48%, #f08d5e 82%, #ffc77d 97%, #33211c 97%); overflow: hidden; }
  h1 { position: relative; margin: 0; font: 700 clamp(33px, 8.5vw, 58px)/1.05 Georgia, serif; letter-spacing: -0.02em; }
  header p { position: relative; margin: 8px 0 0; }
  header svg { position: absolute; left: 0; bottom: -2px; width: 100%; height: 122px; }
  main { max-width: 1060px; margin: 0 auto; padding: 8px 16px 44px; display: grid; gap: 20px; }
  #hall { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 10px; align-content: start; }
  .spot { display: grid; justify-items: center; align-content: start; gap: 8px; padding: 0 0 10px; font: inherit; color: inherit; background: none; border: 2px solid transparent; border-radius: 20px; cursor: pointer; }
  .spot:hover { background: #ffffff12; }
  .spot[aria-pressed="true"] { border-color: #ffc857; background: #ffc8571c; }
  .spot b { line-height: 1.2; }
  .spot small { font-size: 15px; line-height: 1.3; overflow-wrap: anywhere; }
  .round { position: relative; width: 148px; height: 148px; }
  .round i, .round span { position: absolute; top: 50%; left: 50%; display: grid; place-items: center; border-radius: 50%; font-style: normal; }
  .round i { width: 74px; height: 74px; margin: -37px; font-size: 30px; background: radial-gradient(#d99a5f, #a9683a); box-shadow: 0 6px 16px #0007; }
  .round span { width: 34px; height: 34px; margin: -17px; font-size: 16px; font-weight: 700; border: 2px dashed #c9a58a; }
  .taken .round i { background: radial-gradient(#ffe3a0, #e7a23c); box-shadow: 0 0 34px #ffb84a99; }
  .taken .round span.who { color: #2a1a12; background: #ff9d76; border: 0; }
  form { display: grid; gap: 14px; align-self: start; padding: 20px; color: #2a1a12; background: #fff3e2; border-radius: 20px; }
  h2 { margin: 0; font: 700 25px/1.15 Georgia, serif; }
  label { display: grid; gap: 5px; font-size: 16px; font-weight: 600; }
  input { width: 100%; padding: 12px; font: inherit; font-size: 17px; font-weight: 400; color: inherit; background: #fff; border: 2px solid #a98a72; border-radius: 10px; }
  button.main { padding: 14px; font: inherit; font-weight: 700; color: #2a1a12; background: #ffc857; border: 0; border-radius: 10px; cursor: pointer; }
  button.main:hover { background: #ffd67e; }
  button.link { padding: 8px 0; font: inherit; font-size: 16px; color: #7a3b1d; text-decoration: underline; background: none; border: 0; cursor: pointer; }
  :focus-visible { outline: 3px solid #4aa3ff; outline-offset: 2px; }
  #say { position: sticky; top: 0; z-index: 1; margin: 0; padding: 14px 0; min-height: 78px; display: grid; align-items: center; font-weight: 600; background: #33211c; }
  #say.no { color: #ffb59e; }
  @media (min-width: 860px) { header { height: 290px; padding-top: 42px; } main { grid-template-columns: 1fr 330px; gap: 16px 48px; } #say { grid-column: 1 / -1; min-height: 54px; } #hall { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 34px 14px; } }
</style>
<header>
  <svg viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true">
    <path fill="#6d4468" d="M0 120V70l120-38 90 30 130-56 140 62 120-40 130 44 150-62 120 50 100-28 100 36v52z"/>
    <path fill="#ffe9d6" d="M340 6l-46 20 26 4 18-8 22 12 24-6zM880 10l-50 21 28 5 22-10 20 12 26-8z"/>
    <path fill="#33211c" d="M0 120V98l170-18 190 20 210-22 220 20 190-16 220 16v22z"/>
  </svg>
  <h1>${CAFE}</h1>
  <p>Ужин с видом на Ала-Тоо</p>
</header>
<main>
  <p id="say" role="status">Выберите столик. Горит свеча: он занят, нажмите на него, чтобы пересадить гостей.</p>
  <section id="hall" aria-label="Столики"></section>
  <form>
    <h2 id="chosen"></h2>
    <label>Кто придёт, через запятую <input name="guests" placeholder="Айдана, Бекзат" autocomplete="off" required></label>
    <label><span id="cake"></span> <input name="cakes" type="number" min="0" value="0" required></label>
    <button class="main">Забронировать</button>
    <button class="link" type="button">Новый вечер: убрать все брони</button>
  </form>
</main>
<script>
  const $ = (selector) => document.querySelector(selector), form = $("form");
  const el = (tag, text, ...inside) => { const node = document.createElement(tag); node.append(text, ...inside); return node; };
  const load = async (url) => (await fetch(url)).json();
  let tables = [], bookings = [], chosen = 1, moving = null;

  const say = (text, ok = true) => { $("#say").textContent = text; $("#say").className = ok ? "" : "no"; };
  const send = (method, url, body) => fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const names = (booking) => booking.guests.map((guest) => guest.name).join(", ");

  async function refresh() {
    let cake;
    [tables, bookings, cake] = await Promise.all([load("/tables"), load("/bookings"), load("/cake")]);
    if (!tables.find((table) => table.id === chosen)?.free) chosen = tables.find((table) => table.free)?.id;
    $("#cake").textContent = "Торт «" + cake.title + "», осталось: " + cake.left;
    draw();
  }

  function draw() {
    $("#chosen").textContent = tables.find((table) => table.id === chosen)?.name ?? "Все столики заняты";
    $("#hall").replaceChildren(...tables.map((table) => {
      const booking = table.free ? null : bookings.find((b) => b.tableId === table.id);
      const round = el("div", el("i", booking ? "🕯️" : ""));
      round.className = "round";
      for (let i = 0; i < table.seats; i++) {
        const guest = booking?.guests[i], chair = el("span", guest ? guest.name[0].toUpperCase() : ""), turn = (360 / table.seats) * i;
        chair.style.transform = "rotate(" + turn + "deg) translateY(-56px) rotate(-" + turn + "deg)";
        if (guest) chair.className = "who";
        round.append(chair);
      }
      const spot = el("button", round, el("b", table.name), el("small", booking ? names(booking) : "свободен, мест: " + table.seats));
      spot.className = table.free ? "spot" : "spot taken";
      spot.setAttribute("aria-pressed", String(moving ? booking === moving : table.id === chosen));
      spot.onclick = () => choose(table, booking);
      return spot;
    }));
  }

  async function choose(table, booking) {
    if (booking) {
      moving = booking === moving ? null : booking;
      say(moving ? names(booking) + ": выберите свободный столик, чтобы пересесть." : "Остаёмся на месте.");
    } else if (moving) {
      const res = await send("PATCH", "/bookings/" + moving.id + "/table", { tableId: table.id });
      say(res.ok ? "Пересели: " + table.name : (await res.json()).message, res.ok);
      moving = null;
      return refresh();
    } else {
      chosen = table.id;
      form.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    draw();
  }

  form.onsubmit = async (event) => {
    event.preventDefault();
    const guests = form.guests.value.split(",").map((name) => ({ name: name.trim() })).filter((guest) => guest.name);
    const res = await send("POST", "/bookings", { tableId: chosen, guests, cakes: Number(form.cakes.value) });
    const answer = await res.json();
    say(res.ok ? "Ждём вас! Номер брони: " + answer.id : [answer.message].flat().join(". "), res.ok);
    if (res.ok) { form.reset(); moving = null; refresh(); }
  };
  $(".link").onclick = async () => { await fetch("/bookings", { method: "DELETE" }); moving = null; say("Все столики свободны."); refresh(); };
  refresh();
</script>
</html>`;

@Controller()
export class PageController {
  @Get()
  @Header("Content-Type", "text/html; charset=utf-8")
  page() {
    return PAGE;
  }
}
