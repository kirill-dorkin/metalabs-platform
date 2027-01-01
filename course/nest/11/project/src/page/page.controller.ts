import { Controller, Get, Header } from "@nestjs/common";
import { COLORS, WALL } from "../wall/paint";

// сама стена: http://localhost:3000. Страница спрашивает тот же сервер: /tags
const PAGE = `<!doctype html>
<html lang="ru">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${WALL}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; font: 17px/1.45 system-ui, sans-serif; color: #fff; background: #2b1a18; }
  #brick { min-height: 100vh; padding: 30px 16px 40px; display: grid; gap: 36px; align-content: start;
    background-color: #5a2f28;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='80'%3E%3Cpath fill='%23351b18' d='M0 0h120v80H0z'/%3E%3Cg fill='%235c312a'%3E%3Cpath d='M3 3h54v34H3zM-27 43h54v34h-54zM93 43h54v34H93z'/%3E%3C/g%3E%3Cpath fill='%23653730' d='M63 3h54v34H63z'/%3E%3Cpath fill='%23532b25' d='M33 43h54v34H33z'/%3E%3C/svg%3E"); }
  h1, .tag b, #preview { font-family: Impact, "Arial Black", "Roboto Condensed", sans-serif; font-weight: 900; font-style: italic; text-transform: uppercase; overflow-wrap: anywhere; paint-order: stroke; -webkit-text-stroke: 10px #140b0a; }
  h1 { margin: 0; text-align: center; font-size: clamp(38px, 11vw, 76px); line-height: 1.02; letter-spacing: 0.01em; color: #fff; }
  #wall { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; align-content: start; gap: 26px 30px; }
  .tag { max-width: 100%; padding: 6px 12px; font: inherit; color: var(--c); background: none; border: 0; border-radius: 12px; cursor: pointer; transform: rotate(var(--turn)); }
  .tag b { display: block; font-size: clamp(30px, calc(var(--size) * 1vw + 18px), 74px); line-height: 1.06; }
  .tag small { display: inline-block; margin-top: 8px; padding: 1px 10px; font-size: 16px; color: #fff; background: #140b0a; border-radius: 99px; }
  .tag:hover { background: #140b0a66; }
  #wall p { margin: 24px 0; max-width: 320px; text-align: center; font-size: 19px; padding: 14px 18px; background: #140b0a; border-radius: 14px; }
  form { width: 100%; max-width: 380px; margin: 0 auto; align-self: start; display: grid; gap: 11px; padding: 18px 20px 14px; color: #1d1412; background: #f4ead9; border-radius: 18px; box-shadow: 0 16px 44px #0009; }
  #preview { min-height: 76px; margin: 0; padding: 12px; display: grid; place-items: center; text-align: center; font-size: 29px; line-height: 1.08; color: var(--c); background: #5c312a; border-radius: 12px; -webkit-text-stroke-width: 7px; }
  label { display: grid; gap: 5px; font-size: 16px; font-weight: 600; }
  input { width: 100%; padding: 10px 12px; font: inherit; font-size: 17px; font-weight: 400; color: inherit; background: #fff; border: 2px solid #97806d; border-radius: 10px; }
  fieldset { display: flex; flex-wrap: wrap; gap: 7px; margin: 0; padding: 0; border: 0; }
  legend { padding: 0 0 5px; font-size: 16px; font-weight: 600; }
  fieldset label { position: relative; width: 42px; height: 42px; background: var(--c); border: 2px solid #1d1412; border-radius: 50%; cursor: pointer; }
  fieldset input { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: pointer; }
  fieldset label:has(:checked) { box-shadow: 0 0 0 2px #f4ead9, 0 0 0 5px #1d1412; }
  button.main { padding: 14px; font: inherit; font-weight: 700; color: #fff; background: #b3261e; border: 0; border-radius: 10px; cursor: pointer; }
  button.main:hover { background: #962019; }
  button.link { padding: 6px 0; font: inherit; font-size: 16px; color: #7c2018; text-decoration: underline; background: none; border: 0; cursor: pointer; }
  [hidden] { display: none; }
  :focus-visible, fieldset label:has(:focus-visible) { outline: 3px solid #4aa3ff; outline-offset: 3px; }
  #say { margin: 0; min-height: 50px; font-weight: 600; }
  #say.no { color: #a3230a; }
  @media (min-width: 900px) {
    #brick { grid-template-columns: 1fr 360px; gap: 40px 48px; padding: 40px 48px; }
    h1 { grid-column: 1 / -1; }
    #wall { padding-top: 20px; gap: 40px 44px; }
  }
</style>
<div id="brick">
  <h1>${WALL}</h1>
  <section id="wall" aria-label="Надписи"></section>
  <form>
    <p id="preview" aria-hidden="true"></p>
    <label>Надпись <input name="text" required maxlength="28" autocomplete="off"></label>
    <label>Ваш ник <input name="nick" required maxlength="16" autocomplete="username"></label>
    <label>Секретное слово <input name="word" type="password" required autocomplete="current-password"></label>
    <fieldset id="paint"><legend>Краска</legend></fieldset>
    <button class="main"></button>
    <p id="say" role="status"></p>
    <button class="link" type="button"></button>
  </form>
</div>
<script>
  const COLORS = ${JSON.stringify(COLORS)};
  const $ = (selector) => document.querySelector(selector), form = $("form");
  const el = (tag, text, ...inside) => { const node = document.createElement(tag); node.append(text, ...inside); return node; };
  let mine = false, last = "";

  COLORS.forEach((color, i) => {
    const input = el("input", ""), label = el("label", "", input);
    Object.assign(input, { type: "radio", name: "color", value: color, defaultChecked: i === 0, ariaLabel: "Краска " + (i + 1) });
    label.style.setProperty("--c", color);
    $("#paint").append(label);
  });

  const say = (text, ok = true) => { $("#say").textContent = text; $("#say").className = ok ? "" : "no"; };

  // mine: меняем надпись, которая уже есть. Иначе рисуем новую
  function mode(next) {
    mine = next;
    $("#paint").hidden = mine;
    $(".main").textContent = mine ? "Перерисовать свою" : "Написать на стене";
    $(".link").textContent = mine ? "Нарисовать новую" : "Перерисовать свою надпись";
    say(mine ? "Нужно то же секретное слово, что и в первый раз." : "Слово: от 8 знаков, буквы и цифры. По нему стена узнает вас.");
  }

  function preview() {
    $("#preview").textContent = form.text.value || "Ваша надпись";
    $("#preview").style.setProperty("--c", form.color.value);
  }

  async function draw() {
    const tags = await (await fetch("/tags")).json(), now = JSON.stringify(tags);
    if (now === last) return;
    last = now;
    $("#wall").replaceChildren(...(tags.length ? tags.map((tag) => {
      const button = el("button", el("b", tag.text), el("small", tag.nick)), code = tag.nick.charCodeAt(0) + tag.nick.length * 3;
      button.className = "tag";
      button.title = "Это моя надпись";
      button.style.setProperty("--c", tag.color);
      button.style.setProperty("--turn", (code % 9) - 4 + "deg");
      button.style.setProperty("--size", tag.text.length > 16 ? 2 : 3 + (code % 3));
      button.onclick = () => { mode(true); form.nick.value = tag.nick; form.color.value = COLORS.includes(tag.color) ? tag.color : COLORS[0]; preview(); form.text.focus(); };
      return button;
    }) : [el("p", "Здесь пока чисто. Возьмите краску и напишите первым.")]));
  }

  form.oninput = preview;
  form.onsubmit = async (event) => {
    event.preventDefault();
    const { nick, word, text, color } = Object.fromEntries(new FormData(form));
    const res = await fetch("/tags", { method: mine ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(mine ? { nick, word, text } : { nick, word, text, color }) });
    const answer = await res.json();
    if (!res.ok) return say([answer.message].flat().join(". "), false);
    form.reset(); mode(false); preview(); say("Готово, надпись на стене."); draw();
  };
  $(".link").onclick = () => mode(!mine);
  mode(false); preview(); draw();
  setInterval(draw, 5000); // друзья тоже пишут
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
