// Скриншоты страницы в системном Chrome (без puppeteer): протокол DevTools через WebSocket.
// node tools/shot.mjs <url> <out.png> [ширина=1440] [высота=900] [--full] [--wait=600] [--js="код до снимка"] [--scale=2]
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [url, out, w = "1440", h = "900", ...rest] = process.argv.slice(2);
const opt = Object.fromEntries(rest.map((a) => { const m = a.match(/^--(\w+)(?:=([\s\S]*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9300 + Math.floor(Math.random() * 500);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "shot-"));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, "--hide-scrollbars", "--no-first-run", "--no-default-browser-check", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function json(p, method = "GET") {
  for (let i = 0; i < 50; i++) {
    try { return await (await fetch(`http://127.0.0.1:${port}${p}`, { method })).json(); } catch { await sleep(100); }
  }
  throw new Error("Chrome не отвечает");
}

try {
  await json("/json/version");
  const target = await json("/json/new?about:blank", "PUT");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0;
  const pending = new Map();
  const events = [];
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else events.push(m);
  });
  const send = (method, params = {}) => new Promise((r) => { const n = ++id; pending.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  const scale = Number(opt.scale || 2), W = Number(w), H = Number(h);
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: scale, mobile: W < 768 });
  await send("Page.navigate", { url });
  for (let i = 0; i < 100 && !events.some((e) => e.method === "Page.loadEventFired"); i++) await sleep(100);
  await sleep(Number(opt.wait || 600));
  if (opt.js) {
    const r = await send("Runtime.evaluate", { expression: `(async () => { ${opt.js} })()`, awaitPromise: true });
    if (r.result?.exceptionDetails) console.error("JS:", r.result.exceptionDetails.exception?.description);
    await sleep(Number(opt.after || 700));
  }
  const errors = events.filter((e) => e.method === "Runtime.exceptionThrown").map((e) => e.params.exceptionDetails.exception?.description);
  if (errors.length) console.error("Ошибки страницы:", errors.join(" | "));
  let clip;
  if (opt.full) {
    const m = await send("Page.getLayoutMetrics");
    const height = Math.ceil(m.result.cssContentSize.height);
    await send("Emulation.setDeviceMetricsOverride", { width: W, height, deviceScaleFactor: scale, mobile: W < 768 });
    await sleep(300);
    clip = { x: 0, y: 0, width: W, height, scale: 1 };
  }
  const shot = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip, captureBeyondViewport: true } : {}) });
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, Buffer.from(shot.result.data, "base64"));
  console.log("✓", out);
  ws.close();
} finally {
  chrome.kill();
  setTimeout(() => fs.rmSync(dir, { recursive: true, force: true }), 300);
}
