import { Controller, Get, Header } from "@nestjs/common";
import { FACES, PLANET, SHIP } from "../ship/ship";

// ракета: http://localhost:3000. Страница спрашивает тот же сервер: /tickets и /windows
const PAGE = `<!doctype html>
<html lang="ru">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${SHIP}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; font: 17px/1.45 system-ui, sans-serif; color: #fff1e0;
    background: radial-gradient(circle at 12% 9%, #fff 0 1.5px, transparent 2px) 0 0 / 370px 290px, radial-gradient(circle at 64% 38%, #fff 0 1px, transparent 2px) 0 0 / 510px 430px, radial-gradient(circle at 83% 71%, #ffd9b0 0 1px, transparent 2px) 0 0 / 230px 310px, radial-gradient(circle at 31% 88%, #ffd9b0 0 1.5px, transparent 2px) 0 0 / 610px 370px, linear-gradient(#150f24, #3a1a33 45%, #8d3a2c 82%, #c9592f); }
  header { position: relative; overflow: hidden; max-width: 1040px; margin: 0 auto; padding: 26px 20px 30px; }
  h1 { position: relative; margin: 0; font: 800 clamp(38px, 11vw, 78px)/1 "Trebuchet MS", system-ui, sans-serif; letter-spacing: -0.03em; }
  header p { position: relative; margin: 10px 0 0; max-width: 60%; }
  .planet { position: absolute; right: -30px; top: -34px; width: clamp(128px, 27vw, 250px); aspect-ratio: 1; border-radius: 50%;
    background: radial-gradient(circle at 62% 30%, #b8482a 0 9%, transparent 10%), radial-gradient(circle at 28% 66%, #b8482a 0 12%, transparent 13%), radial-gradient(circle at 72% 72%, #c2512e 0 6%, transparent 7%), radial-gradient(circle at 34% 30%, #f59a62, #d9633a 58%, #933522); }
  main { max-width: 1040px; margin: 0 auto; padding: 0 16px 50px; display: grid; gap: 22px; justify-items: center; }
  .rocket { position: relative; width: 100%; max-width: 330px; padding-bottom: 92px; }
  .nose { width: 246px; height: 116px; margin: 0 auto; background: linear-gradient(90deg, #e2452f 55%, #b93222); border-radius: 50% 50% 0 0 / 100% 100% 0 0; }
  #windows { position: relative; z-index: 1; width: 246px; margin: 0 auto; padding: 18px 12px 20px; display: grid; grid-template-columns: 1fr 1fr; gap: 14px 6px; background: linear-gradient(90deg, #fff6ea 55%, #ead6c2); border-radius: 0 0 26px 26px; }
  .fin { position: absolute; bottom: 74px; width: 76px; height: 132px; background: #b93222; }
  .fin.left { left: 0; border-radius: 90% 0 0 12px; }
  .fin.right { right: 0; border-radius: 0 90% 12px 0; }
  .fire { position: absolute; left: 50%; bottom: 0; width: 92px; height: 104px; margin-left: -46px; border-radius: 20% 20% 50% 50% / 10% 10% 90% 90%; background: radial-gradient(ellipse at 50% 0, #fff3b8 22%, #ffb938 48%, #ff6a2b 76%, transparent 78%); transform-origin: top; animation: fire 0.5s ease-in-out infinite alternate; }
  @keyframes fire { to { transform: scaleY(0.84); } }
  @media (prefers-reduced-motion: reduce) { .fire { animation: none; } }
  .win { display: grid; justify-items: center; gap: 4px; min-width: 0; padding: 4px 0; font: inherit; color: #2a1a20; background: none; border: 0; border-radius: 16px; cursor: pointer; }
  .win i { display: grid; place-items: center; width: 92px; height: 92px; font-style: normal; font-size: 46px; line-height: 1; border: 9px solid #17797a; border-radius: 50%; background: radial-gradient(circle at 34% 28%, #4b5f8f, #1a1d3b 62%); box-shadow: inset 0 0 0 3px #0d4f52; }
  .win.full i { background: radial-gradient(#ffeab0, #ffc24d); }
  .win.mine i { border-color: #e2452f; }
  .win small { max-width: 100%; font-size: 15px; line-height: 1.25; font-weight: 600; text-align: center; overflow-wrap: anywhere; }
  .win:hover i { filter: brightness(1.14); }
  #say { position: sticky; top: 8px; z-index: 2; margin: 0; min-height: 76px; padding: 12px 16px; display: grid; align-items: center; font-weight: 600; background: #150f24; border-radius: 14px; }
  #say.no { color: #2a0f0a; background: #ffb9a3; }
  #say, form, #pass { width: 100%; max-width: 440px; }
  form, #pass { display: grid; gap: 14px; padding: 20px; color: #2a1a20; background: #fff6ea; border-radius: 18px; }
  h2 { margin: 0; font: 800 26px/1.15 "Trebuchet MS", system-ui, sans-serif; letter-spacing: -0.01em; }
  label { display: grid; gap: 5px; font-weight: 600; font-size: 16px; }
  input { width: 100%; padding: 12px; font: inherit; font-size: 17px; font-weight: 400; color: inherit; background: #fff; border: 2px solid #9a7f74; border-radius: 10px; }
  dl { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 0; padding-bottom: 16px; border-bottom: 3px dashed #cbb29f; }
  dt { font-size: 15px; color: #6d534a; }
  dd { margin: 0; font-weight: 800; font-size: 20px; line-height: 1.2; overflow-wrap: anywhere; }
  #token { margin: 0; font: 15px/1.5 ui-monospace, Menlo, Consolas, monospace; overflow-wrap: anywhere; }
  .h { color: #a3291a; } .p { color: #6a2b91; } .s { color: #0b6566; }
  .bad { color: #fff; background: #a3291a; }
  ul { margin: 0; padding: 0; list-style: none; font-size: 16px; }
  li::before { content: ""; display: inline-block; width: 12px; height: 12px; margin-right: 8px; border-radius: 50%; background: currentColor; }
  button.main { padding: 14px; font: inherit; font-weight: 700; color: #fff; background: #b42d1c; border: 0; border-radius: 10px; cursor: pointer; }
  button.main:hover { background: #942214; }
  button.link { justify-self: start; padding: 6px 0; font: inherit; font-size: 16px; color: #8e2416; text-decoration: underline; background: none; border: 0; cursor: pointer; }
  [hidden] { display: none !important; }
  :focus-visible { outline: 3px solid #49b6ff; outline-offset: 2px; }
  @media (min-width: 860px) { header { padding: 44px 20px 26px; } main { grid-template-columns: 1fr 440px; grid-template-rows: auto 1fr; align-items: start; gap: 16px 40px; } .rocket { grid-area: 1 / 1 / 3 / 2; } #say { grid-area: 1 / 2; } form, #pass { grid-area: 2 / 2; } .planet { top: -84px; right: 20px; } }
</style>
<header>
  <div class="planet" aria-hidden="true"></div>
  <h1>${SHIP}</h1>
  <p>Следующая остановка: ${PLANET}. Посадка идёт.</p>
</header>
<main>
  <p id="say" role="status">Купите билет, потом нажмите на свободное окно.</p>
  <form>
    <h2>Касса</h2>
    <label>Кто летит <input name="name" maxlength="14" autocomplete="off" required></label>
    <button class="main">Купить билет</button>
  </form>
  <section class="rocket" aria-label="Окна ракеты">
    <div class="nose"></div>
    <div class="fin left"></div>
    <div class="fin right"></div>
    <div class="fire"></div>
    <div id="windows"></div>
  </section>
  <section id="pass" hidden>
    <h2>Посадочный билет</h2>
    <dl>
      <div><dt>Пассажир</dt><dd id="name"></dd></div>
      <div><dt>Билет действует ещё</dt><dd id="left"></dd></div>
    </dl>
    <p id="token"></p>
    <ul>
      <li class="h">чем подписан</li>
      <li class="p">данные: прочитает любой</li>
      <li class="s">подпись: её ставит только сервер</li>
    </ul>
    <button class="main" id="forge" type="button"></button>
    <button class="link" id="again" type="button">Купить билет на другое имя</button>
  </section>
</main>
<script>
  const FACES = ${JSON.stringify(FACES)};
  const $ = (selector) => document.querySelector(selector), form = $("form");
  const el = (tag, text, ...inside) => { const node = document.createElement(tag); node.append(text, ...inside); return node; };
  let ticket = sessionStorage.getItem("ticket"), forged = false, last = "", timer;

  const say = (text, ok = true) => { $("#say").textContent = text; $("#say").className = ok ? "" : "no"; };
  // данные билета читаются без всякого секрета: это base64url
  const read = (part) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(part.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0))));
  const write = (data) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(data)))).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
  // поддельный билет: имя переписали, а подпись осталась старой
  const shown = () => {
    const [head, data, sign] = ticket.split(".");
    return forged ? [head, write({ ...read(data), name: "Капитан" }), sign] : [head, data, sign];
  };

  function pass() {
    form.hidden = !!ticket;
    $("#pass").hidden = !ticket;
    if (!ticket) return;
    const [head, data, sign] = shown(), parts = [["h", head], ["p" + (forged ? " bad" : ""), data], ["s", sign]];
    $("#name").textContent = read(data).name;
    $("#token").replaceChildren(...parts.flatMap(([name, text], i) => { const span = el("span", text); span.className = name; return i ? [".", span] : [span]; }));
    $("#forge").textContent = forged ? "Вернуть настоящий билет" : "Подделать: вписать «Капитан»";
    clearInterval(timer);
    timer = setInterval(clock, 1000);
    clock();
  }

  function clock() {
    if (!ticket) return;
    const seconds = Math.max(0, Math.round(read(ticket.split(".")[1]).exp - Date.now() / 1000));
    $("#left").textContent = seconds ? Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") : "срок вышел";
  }

  async function draw() {
    const windows = await (await fetch("/windows")).json(), me = ticket && read(ticket.split(".")[1]).sub, now = JSON.stringify([windows, me]);
    if (now === last) return;
    last = now;
    $("#windows").replaceChildren(...windows.map((w) => {
      const mine = !!me && w.passengerId === me, button = el("button", el("i", w.passenger ? FACES[w.passengerId % FACES.length] : ""), el("small", w.passenger ? w.passenger.name : "свободно"));
      button.className = "win" + (w.passenger ? " full" : "") + (mine ? " mine" : "");
      button.setAttribute("aria-label", "Окно " + w.id + ": " + (mine ? "ваше" : w.passenger ? w.passenger.name : "свободно"));
      button.onclick = () => press(w, windows.find((x) => me && x.passengerId === me));
      return button;
    }));
  }

  const ask = (method, id) => fetch("/windows/" + id, { method, headers: ticket ? { Authorization: "Bearer " + shown().join(".") } : {} });

  // нажали на окно: свободное занимаем, занятое пробуем освободить. Можно или нет, решает сервер
  async function press(w, mine) {
    let res = await ask(w.passenger ? "DELETE" : "POST", w.id);
    if (res.ok && !w.passenger && mine) res = await ask("DELETE", mine.id);
    say(res.ok ? (w.passenger ? "Окно " + w.id + " свободно. Выберите другое." : "Вы у окна " + w.id + ". Пристегнитесь!") : res.status + ": " + (await res.json()).message, res.ok);
    draw();
  }

  form.onsubmit = async (event) => {
    event.preventDefault();
    const res = await fetch("/tickets", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: form.elements.name.value.trim() }) });
    const answer = await res.json();
    if (!res.ok) return say([answer.message].flat().join(". "), false);
    ticket = answer.ticket; forged = false; sessionStorage.setItem("ticket", ticket);
    form.reset(); pass(); draw(); say("Билет у вас. Теперь выберите окно.");
  };
  $("#forge").onclick = () => { forged = !forged; pass(); say(forged ? "Имя в билете другое, подпись старая. Нажмите на любое окно." : "Билет снова настоящий."); };
  $("#again").onclick = () => { ticket = null; forged = false; sessionStorage.removeItem("ticket"); pass(); draw(); say("Друг тоже летит? Впишите имя."); };
  pass(); draw();
  setInterval(draw, 4000); // друзья тоже садятся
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
