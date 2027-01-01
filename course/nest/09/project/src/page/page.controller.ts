import { Controller, Get, Header } from "@nestjs/common";

// пульт парка: http://localhost:3000. Страница спрашивает тот же сервер: /dinos и /dinos/wanted
const PAGE = `<!doctype html>
<html lang="ru">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Парк динозавров</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; overflow-x: hidden; font: 17px/1.45 system-ui, sans-serif; color: #241a10; background: #f6e7c1; }
  body::before { content: ""; display: block; height: 18px; background: repeating-linear-gradient(-45deg, #241a10 0 18px, #ffc300 18px 36px); }
  main { max-width: 1000px; margin: 0 auto; padding: 24px 16px 40px; }
  h1 { margin: 0 0 14px; font-size: clamp(34px, 9vw, 60px); line-height: 1; letter-spacing: -0.03em; }
  #state { display: flex; align-items: center; gap: 12px; margin: 0 0 22px; padding: 12px 16px; font-size: 19px; font-weight: 700; color: #fff; background: #2d6a4f; border-radius: 12px; }
  #state::before { content: ""; flex: none; width: 16px; height: 16px; border-radius: 50%; background: #b7e4c7; }
  #state.alarm { background: #b3141f; }
  #state.alarm::before { background: #ffc300; animation: blink 0.8s steps(2) infinite; }
  @keyframes blink { 50% { opacity: 0.15; } }
  ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 210px), 1fr)); gap: 16px; margin: 0; padding: 0; list-style: none; }
  #map { grid-template-columns: repeat(auto-fill, minmax(min(100%, 170px), 1fr)); }
  #map li { display: grid; grid-template-rows: auto auto 1fr auto; overflow: hidden; background: #fffaf0; border: 3px solid #241a10; border-radius: 16px; }
  #map i { position: relative; height: 130px; display: grid; place-items: end center; font-size: 78px; line-height: 1.1; font-style: normal; background: linear-gradient(#a8dadc 62%, #74a657 62%); }
  /* забор поверх динозавра */
  #map i::after { content: ""; position: absolute; inset: 62px 0 0; background: linear-gradient(#3d4a44 0 5px, transparent 5px 30px, #3d4a44 30px 35px, transparent 35px), repeating-linear-gradient(90deg, #3d4a44 0 5px, transparent 5px 30px); opacity: 0.75; }
  b { display: block; font-size: 21px; overflow-wrap: anywhere; }
  #map b { padding: 12px 14px 0; }
  #map p { margin: 0; padding: 2px 14px 12px; }
  button { min-height: 46px; padding: 8px 18px; font: inherit; font-weight: 700; color: #241a10; background: #ffc300; border: 0; cursor: pointer; }
  button:hover { background: #ffd54a; }
  #map button { padding: 8px 6px; border-top: 3px solid #241a10; }
  button:focus-visible { outline: 4px solid #1b6fd1; outline-offset: -4px; }
  #search { padding: 28px 16px 48px; color: #f6e7c1; background: #241a10; }
  #search > div { max-width: 968px; margin: 0 auto; }
  h2 { margin: 0 0 16px; font-size: 28px; }
  #search button { margin-top: 24px; border-radius: 12px; }
  #wanted li { padding: 16px; text-align: center; color: #241a10; background: #ecd6a2; border-radius: 4px; transform: rotate(-1.5deg); }
  #wanted li:nth-child(even) { transform: rotate(1.5deg); }
  #wanted i { display: block; font-size: 72px; line-height: 1.2; font-style: normal; }
  #wanted small { display: block; font-size: 15px; font-weight: 800; letter-spacing: 0.08em; color: #8f0f18; }
  #wanted p { margin: 4px 0 0; }
  #run { position: fixed; bottom: 6vh; left: 100%; font-size: 120px; line-height: 1; pointer-events: none; }
  #run.go { animation: run 1.6s linear; }
  @keyframes run { to { transform: translateX(calc(-100vw - 200px)); } }
  @media (prefers-reduced-motion: reduce) { #run.go, #state.alarm::before { animation: none; } }
</style>
<main>
  <h1>Парк динозавров</h1>
  <p id="state" role="status">Считаем динозавров</p>
  <ul id="map"></ul>
</main>
<section id="search" hidden>
  <div>
    <h2>Розыск</h2>
    <ul id="wanted"></ul>
    <button id="catch">Поймать всех</button>
  </div>
</section>
<div id="run" aria-hidden="true"></div>
<script>
  const $ = (selector) => document.querySelector(selector), run = $("#run");
  const el = (tag, ...inside) => { const node = document.createElement(tag); node.append(...inside); return node; };
  const ask = async (url, method) => {
    const res = await fetch(url, { method });
    if (!res.ok) throw new Error(res.status);
    return res.json();
  };
  const say = (text, alarm) => { $("#state").textContent = text; $("#state").className = alarm ? "alarm" : ""; };
  const act = (work) => async () => {
    try { await work(); await draw(); } catch { say("Сервер не ответил. Посмотрите в терминал.", true); }
  };

  async function draw() {
    const map = await ask("/dinos"), wanted = await ask("/dinos/wanted");
    say(wanted.length ? "Тревога! На свободе: " + wanted.length : "Все на месте: " + map.length, wanted.length > 0);
    $("#map").replaceChildren(...map.map((dino) => {
      const open = el("button", "Открыть вольер");
      open.setAttribute("aria-label", "Открыть вольер: " + dino.name);
      open.onclick = act(async () => {
        await ask("/dinos/" + dino.id, "DELETE");
        run.textContent = dino.icon;
        run.className = "";
        void run.offsetWidth; // запустить пробежку заново
        run.className = "go";
      });
      return el("li", el("i", dino.icon), el("b", dino.name), el("p", dino.kind, el("br"), "Ест: " + (dino.food ?? "пока не знаем")), open);
    }));
    $("#search").hidden = !wanted.length;
    $("#wanted").replaceChildren(...wanted.map((dino) => el("li", el("small", "РАЗЫСКИВАЕТСЯ"), el("i", dino.icon), el("b", dino.name), el("p", dino.kind), el("p", "Приманка: " + (dino.food ?? "неизвестна")))));
  }

  $("#catch").onclick = act(() => ask("/dinos/catch", "POST"));
  act(async () => {})();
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
