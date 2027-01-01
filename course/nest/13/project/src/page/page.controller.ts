import { Controller, Get, Header } from "@nestjs/common";
import { Public } from "../auth/public.decorator";
import { FACES, SHIP } from "../ship/ship";

// корабль: http://localhost:3000. Страница спрашивает тот же сервер: /crew, /board, /cabin, /soup, /wheel, /chests
const PAGE = `<!doctype html>
<html lang="ru">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${SHIP}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: flex; flex-direction: column; font: 17px/1.45 system-ui, sans-serif; color: #08323d; overflow-x: hidden;
    background: radial-gradient(circle at 84% 110px, #fff7b8 0 46px, #ffe98a66 47px 78px, transparent 79px), linear-gradient(#8fe3e0, #d8f6e4 420px); }
  h1, h2 { margin: 0; font-family: Georgia, "Times New Roman", serif; font-weight: 900; letter-spacing: -0.02em; }
  h1 { font-size: clamp(38px, 10vw, 66px); line-height: 0.98; max-width: 9ch; }
  h2 { font-size: 24px; line-height: 1.15; }
  main { position: relative; z-index: 1; width: 100%; max-width: 1120px; margin: 0 auto; padding: 26px 16px 40px; display: grid; gap: 22px; }
  header p { margin: 12px 0 0; max-width: 30ch; }
  .team { display: grid; gap: 12px; align-content: start; }
  #crew { display: flex; flex-wrap: wrap; gap: 8px; }
  .pirate { display: flex; align-items: center; gap: 10px; padding: 7px 14px 7px 8px; font: inherit; text-align: left; color: inherit; background: #fff; border: 3px solid transparent; border-radius: 16px; cursor: pointer; }
  .pirate:hover { border-color: #08323d55; }
  .pirate[aria-pressed="true"] { color: #fff; background: #b3202e; }
  .pirate i { font-style: normal; font-size: 32px; line-height: 1; }
  .pirate b { display: block; line-height: 1.2; overflow-wrap: anywhere; }
  .pirate small { font-size: 15px; }
  form { display: flex; gap: 8px; max-width: 420px; }
  input { flex: 1; min-width: 0; padding: 12px 14px; font: inherit; color: inherit; background: #fff; border: 2px solid #2b6b75; border-radius: 12px; }
  form button { padding: 12px 18px; font: inherit; font-weight: 700; color: #fff; background: #08323d; border: 0; border-radius: 12px; cursor: pointer; }
  form button:hover { background: #0f5261; }

  .ship { position: relative; width: 100%; max-width: 600px; margin: 0 auto; transform-origin: 50% 90%; animation: sway 7s ease-in-out infinite alternate; }
  @keyframes sway { from { transform: rotate(-0.7deg); } to { transform: rotate(0.7deg); } }
  .ship.turn { animation: turn 1.1s ease-in-out; }
  @keyframes turn { 30% { transform: rotate(-4deg); } 70% { transform: rotate(3deg); } }
  .rig { position: relative; margin-bottom: -6px; }
  .rig svg { display: block; width: 100%; height: auto; }
  #say { position: absolute; left: 19%; right: 19%; top: 34%; height: 39%; margin: 0; display: grid; place-content: center; text-align: center; font-size: clamp(15px, 3.6vw, 19px); line-height: 1.25; font-weight: 700; overflow-wrap: anywhere; }
  #say small { display: block; margin-bottom: 4px; font: 600 15px/1.2 ui-monospace, Menlo, Consolas, monospace; color: #11625c; }
  #say.no small { color: #b3202e; }
  .hull { position: relative; padding: 14px 5% 50px; color: #fff; border-radius: 14px 14px 46% 46% / 14px 14px 36% 36%;
    background: repeating-linear-gradient(#0000 0 33px, #3c1f0e66 33px 36px), linear-gradient(#94542a, #6b3718); border-top: 12px solid #c98a4b; }
  .rooms { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  .room { position: relative; min-width: 0; padding: 8px 4px 10px; display: grid; justify-items: center; align-content: end; gap: 4px; font: inherit; color: #fff; background: #2b1408; border: 4px solid #d99b58; border-radius: 14px; cursor: pointer; }
  .rooms > .room { min-height: 122px; }
  .room:hover { background: #42210f; }
  .room .it { font-size: 50px; line-height: 1.1; }
  .room .who { position: absolute; right: 2px; top: 2px; font-size: 30px; line-height: 1; }
  .room b { font-size: 16px; line-height: 1.2; }
  .room.yes { color: #2b1408; background: #ffd35c; border-color: #fff3c4; }
  .room.no { background: #7d1420; border-color: #ff9a8f; animation: shake 0.35s; }
  @keyframes shake { 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
  .hold { margin: 12px auto 0; width: 86%; padding: 10px 12px 14px; background: #2b1408; border-radius: 14px 14px 40px 40px; }
  .hold p { margin: 0 0 8px; text-align: center; font-weight: 700; font-size: 16px; }
  #chests { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
  #chests .room { width: 92px; border-width: 3px; }
  .wheel { width: 54px; height: 54px; }
  .chest { width: 50px; height: 38px; }
  .room.yes .wheel g { stroke: #7a3d12; }
  #chests b { max-width: 100%; font-size: 15px; overflow-wrap: anywhere; }
  .sea { position: relative; z-index: 2; margin-top: -92px; flex: 1 0 150px; pointer-events: none; background: linear-gradient(#0c7f8c, #07505f 400px) 0 26px no-repeat, radial-gradient(circle at 30px 34px, #0c7f8c 31px, transparent 32px) -12px 0 / 60px 30px repeat-x; }
  [hidden] { display: none !important; }
  :focus-visible { outline: 3px solid #0b57d0; outline-offset: 2px; }
  @media (max-width: 430px) { .rooms { gap: 6px; } .room b { font-size: 15px; } .room .it { font-size: 42px; } .wheel { width: 46px; height: 46px; } .hull { padding-left: 4%; padding-right: 4%; } }
  @media (min-width: 900px) { main { grid-template-columns: 1fr 600px; grid-template-rows: auto 1fr; column-gap: 40px; padding-top: 40px; } .ship { grid-column: 2; grid-row: 1 / 3; } }
  @media (prefers-reduced-motion: reduce) { .ship, .ship.turn, .room.no { animation: none; } }
</style>
<main>
  <header>
    <h1>${SHIP}</h1>
    <p>Выберите, кто вы, и походите по кораблю. Куда пустят, решает сервер.</p>
  </header>
  <section class="team">
    <h2>Кто вы сегодня?</h2>
    <div id="crew"></div>
    <form>
      <input name="name" maxlength="14" autocomplete="off" placeholder="Ваше имя" aria-label="Ваше имя" required>
      <button>На борт!</button>
    </form>
  </section>
  <section class="ship" aria-label="Корабль">
    <div class="rig"><svg viewBox="0 0 600 330" aria-hidden="true">
      <path d="M300 20 40 322M300 20l260 302" stroke="#3c1f0e" stroke-width="3" fill="none"/>
      <path d="M293 12h14v318h-14z" fill="#5a2e14"/>
      <path d="M307 14c34-12 52 12 92 0v46c-40 12-58-12-92 0z" fill="#16181d"/>
      <circle cx="350" cy="33" r="9" fill="#fff"/><path d="M345 40h10v7h-10zM336 48l28-8M336 40l28 8" stroke="#fff" stroke-width="3" fill="#fff"/>
      <circle cx="346.500" cy="33" r="2.200" fill="#16181d"/><circle cx="353.500" cy="33" r="2.200" fill="#16181d"/>
      <path d="M84 74h432v12H84z" fill="#5a2e14"/>
      <path d="M100 86h400c-16 62-16 112 8 168-70 22-346 22-416 0 24-56 24-106 8-168z" fill="#fffdf6"/>
      <path d="M100 86h400l-5 24H105zM96 242c70 18 338 18 408 0l4 12c-70 22-346 22-416 0z" fill="#d4303f"/>
    </svg>
    <p id="say" role="status"></p></div>
    <div class="hull">
      <div class="rooms">
        <button class="room" data-go="POST /wheel"><svg class="wheel" viewBox="-50 -50 100 100" aria-hidden="true"><g stroke="#e8b06a" stroke-width="7" stroke-linecap="round"><path d="M0-45V45M-45 0H45M-32-32 32 32M32-32-32 32"/><circle r="27" fill="none" stroke-width="9"/></g><circle r="9" fill="#ffd35c"/></svg><b>Штурвал</b></button>
        <button class="room" data-go="GET /cabin"><span class="it">🗺️</span><b>Каюта</b></button>
        <button class="room" data-go="POST /soup"><span class="it">🍲</span><b>Камбуз</b></button>
      </div>
      <div class="hold"><p>Сундуки команды</p><div id="chests"></div></div>
    </div>
  </section>
</main>
<div class="sea"></div>
<template id="chest"><svg class="chest" viewBox="0 0 64 48" aria-hidden="true"><path d="M5 22C5 9 13 4 20 4h24c7 0 15 5 15 18z" fill="#b8703a"/><path d="M5 24h54v20H5z" fill="#94542a"/><path d="M14 5h6v39h-6zM44 5h6v39h-6zM5 21h54v5H5z" fill="#ffd35c"/><path d="M27 19h10v13H27z" fill="#fff3c4"/><path d="M31 23h2v5h-2z" fill="#2b1408"/></svg></template>
<script>
  const FACES = ${JSON.stringify(FACES)}, RANKS = { captain: "капитан", cook: "кок", sailor: "матрос" };
  const $ = (selector) => document.querySelector(selector);
  const el = (tag, name, ...inside) => { const node = document.createElement(tag); node.className = name; node.append(...inside); return node; };
  const CHEST = $("#chest");
  let me = JSON.parse(sessionStorage.getItem("me")), crew = [];

  const face = (pirate) => FACES[crew.indexOf(pirate) % FACES.length] ?? "🙂";
  const say = (text, code = "", ok = true) => { $("#say").replaceChildren(...(code ? [el("small", "", code)] : []), text); $("#say").className = ok ? "" : "no"; };
  const ask = (method, url, body) => fetch(url, { method, headers: { ...(me ? { Authorization: "Bearer " + me.token } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, body: body && JSON.stringify(body) });
  const clear = () => { document.querySelectorAll(".room").forEach((room) => { room.classList.remove("yes", "no"); room.querySelector(".who")?.remove(); }); };

  // что ответил сервер: словами
  const story = (a) => a.map ? "На карте: " + a.map : a.soup ? a.cook + " подаёт: " + a.soup : a.course ? "Курс: " + a.course : a.loot ? "В сундуке: " + a.loot : [a.message].flat().join(". ");

  async function go(room) {
    const [method, url] = room.dataset.go.split(" "), res = await ask(method, url), answer = await res.json();
    clear();
    room.classList.add(res.ok ? "yes" : "no");
    const mine = crew.find((p) => me && p.name === me.name);
    if (mine) room.append(el("span", "who", face(mine)));
    say(story(answer), room.dataset.go + " → " + res.status, res.ok);
    if (res.ok && answer.course) { $(".ship").classList.remove("turn"); void $(".ship").offsetWidth; $(".ship").classList.add("turn"); }
  }

  async function board(name) {
    const res = await ask("POST", "/board", { name }), answer = await res.json();
    if (!res.ok) return say(story(answer), "POST /board → " + res.status, false);
    me = answer;
    sessionStorage.setItem("me", JSON.stringify(me));
    clear();
    await draw();
    say("Вы " + me.name + ", ваша роль: " + (RANKS[me.role] ?? me.role) + ". Куда пойдёте?");
  }

  async function draw() {
    crew = await (await ask("GET", "/crew")).json();
    $("#crew").replaceChildren(...crew.map((p) => {
      const button = el("button", "pirate", el("i", "", face(p)), el("span", "", el("b", "", p.name), el("small", "", RANKS[p.role] ?? p.role ?? "")));
      button.setAttribute("aria-pressed", String(!!me && me.name === p.name));
      button.onclick = () => board(p.name);
      return button;
    }));
    $("#chests").replaceChildren(...crew.filter((p) => p.chest).map((p) => {
      const button = el("button", "room", CHEST.content.cloneNode(true), el("b", "", p.name));
      button.dataset.go = "GET /chests/" + p.chest.id;
      button.onclick = () => go(button);
      return button;
    }));
  }

  document.querySelectorAll(".rooms .room").forEach((room) => { room.onclick = () => go(room); });
  $(".ship").onanimationend = () => $(".ship").classList.remove("turn");
  $("form").onsubmit = (event) => { event.preventDefault(); board(event.target.elements.name.value.trim()); event.target.reset(); };
  say("Ждём команду на борт");
  draw();
</script>
</html>`;

@Controller()
export class PageController {
  @Public()
  @Get()
  @Header("Content-Type", "text/html; charset=utf-8")
  page() {
    return PAGE;
  }
}
