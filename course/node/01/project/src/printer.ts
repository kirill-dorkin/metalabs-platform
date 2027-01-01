// Принтер чеков: каждую строку печатает в терминал и запоминает, чтобы потом отдать весь чек текстом или страницей
const WIDTH = 32;
const BARS = ["│║▌│", "▌│█│", "║│▌█", "█│║▌", "│▌║█", "▌█│║", "║▌│█", "│█▌║", "█║│▌", "▌║█│"];

const lines: string[] = [];
const html: string[] = [];

const safe = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

function print(text: string, tag: string) {
  lines.push(text);
  html.push(tag);
  console.log(text);
}

export function center(text: string) {
  const left = Math.max(0, Math.floor((WIDTH - text.length) / 2));
  print(" ".repeat(left) + text, `<p>${safe(text)}</p>`);
}

export function row(title: string, price: number) {
  const sum = price + " сом";
  const dots = ".".repeat(Math.max(2, WIDTH - title.length - sum.length - 2));
  print(`${title} ${dots} ${sum}`, `<div><span>${safe(title)}</span><i></i><b>${sum}</b></div>`);
}

export function line() {
  print("-".repeat(WIDTH), "<hr>");
}

// у каждого номера чека свой рисунок из полос
export function barcode(number: number) {
  const bars = [...String(number).padStart(6, "0")].map((digit) => BARS[Number(digit)]).join("");
  const wide: Record<string, string> = { "│": "1px", "║": "2px", "▌": "4px", "█": "6px" };
  const stripes = [...bars].map((bar) => `<u style="width:${wide[bar]}"></u>`).join("");
  print("    " + bars, `<div class="code">${stripes}</div>`);
}

export const receiptText = () => lines.join("\n") + "\n";

export const receiptPage = () => `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Чек за дружбу</title>
<style>
  * { box-sizing: border-box; margin: 0; }
  body { min-height: 100vh; padding: 40px 16px; background: #ffb52e; color: #2a211a; font: clamp(13px, 4vw, 16px)/1.4 ui-monospace, Menlo, Consolas, monospace; }
  main { width: 100%; max-width: 380px; margin: 0 auto; }
  .slot { position: relative; z-index: 1; height: 26px; border-radius: 13px; background: #2a211a; box-shadow: inset 0 -8px 0 #51402f; }
  .window { overflow: hidden; margin: -12px 14px 0; padding: 0 0 24px; filter: drop-shadow(0 12px 10px #8a520055); }
  .paper { padding: 36px 20px 40px; background: #fffdf5; animation: print 2.4s steps(24) both;
    clip-path: polygon(0 0, 100% 0, 100% calc(100% - 10px), 95% 100%, 90% calc(100% - 10px), 85% 100%, 80% calc(100% - 10px), 75% 100%, 70% calc(100% - 10px), 65% 100%, 60% calc(100% - 10px), 55% 100%, 50% calc(100% - 10px), 45% 100%, 40% calc(100% - 10px), 35% 100%, 30% calc(100% - 10px), 25% 100%, 20% calc(100% - 10px), 15% 100%, 10% calc(100% - 10px), 5% 100%, 0 calc(100% - 10px)); }
  p { text-align: center; overflow-wrap: anywhere; }
  p:first-child { font-size: 25px; font-weight: 800; letter-spacing: -0.03em; }
  hr { margin: 14px 0; border: 0; border-top: 2px dashed #2a211a; }
  .paper > div { display: flex; align-items: baseline; gap: 6px; margin: 7px 0; }
  i { flex: 1; min-width: 8px; border-bottom: 2px dotted #b5a793; }
  b { white-space: nowrap; }
  hr ~ hr ~ div { font-weight: 800; }
  hr ~ hr ~ p { margin-top: 18px; }
  .paper > .code { justify-content: center; align-items: stretch; gap: 3px; height: 58px; margin: 22px 0 -8px; }
  u { background: #2a211a; }
  @keyframes print { from { transform: translateY(-100%); } }
  @media (prefers-reduced-motion: reduce) { .paper { animation: none; } }
</style>
</head>
<body>
<main>
<div class="slot"></div>
<div class="window"><div class="paper">
${html.join("\n")}
</div></div>
</main>
</body>
</html>
`;
