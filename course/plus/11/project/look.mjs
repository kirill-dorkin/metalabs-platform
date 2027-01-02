// Готовый файл: собирает сайт, шлёт запросы к API и отправляет форму так же, как браузер.
import { spawn, spawnSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const PORT = 4211, SITE = `http://localhost:${PORT}`;
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1" };

// файл ещё не напечатан: пустой файл остановил бы сборку
const typed = (file) => /export (default|async) /.test(readFileSync(file, "utf8"));
const api = typed("app/api/wishes/route.ts"), action = typed("app/actions.ts"), form = typed("app/WishForm.tsx");
if (!api) rmSync("app/api/wishes/route.ts");
// вместо ненапечатанной формы ставим черновую: она отправляет, но об ошибке молчит
if (!form) writeFileSync("app/WishForm.tsx", !action ? "export default () => <p>Формы ещё нет</p>;\n" : `import { makeWish } from "./actions";
export default () => (
  <form action={async (form: FormData) => { "use server"; await makeWish("", form); }}><input name="text" /><button>Загадать</button></form>
);
`);
rmSync("wishes.json", { force: true });

const build = spawnSync(process.execPath, [next, "build"], { env, encoding: "utf8" });
if (build.status !== 0) { console.log(build.stdout + build.stderr); process.exit(1); }
const server = spawn(process.execPath, [next, "start", "-p", PORT], { env, stdio: "ignore" });
for (let i = 0; i < 100 && !(await fetch(SITE).catch(() => null)); i++) await new Promise((ok) => setTimeout(ok, 200));

const ask = async (method, body) => {
  const answer = await fetch(SITE + "/api/wishes", { method, body: body && JSON.stringify(body) });
  const text = await answer.text();
  console.log(`${method} /api/wishes ${body ? JSON.stringify(body) : ""}\n  → ${answer.status} ${text.startsWith("<") ? "такого адреса нет" : text}`);
};
await ask("GET");
await ask("POST", { text: "Хочу выходной в среду" });
await ask("POST", { text: "я" });
await ask("DELETE");

const clean = async (answer) => (await answer.text()).replace(/<!--.*?-->/gs, "");
const list = (html) => [...html.matchAll(/<li>(.*?)<\/li>/g)].map(([, wish]) => "  ⭐ " + wish).join("\n");
const open = async () => clean(await fetch(SITE));
console.log("\nстраница:\n" + list(await open()));

if (!action) console.log("  формы ещё нет");
else for (const text of ["Хочу кота", "я"]) {
  const before = await open(), data = new FormData();
  // скрытые поля Next.js: по ним сервер узнаёт, какое действие вызвать
  for (const [, name, value = ""] of before.matchAll(/<input type="hidden" name="([^"]*)"(?: value="([^"]*)")?/g))
    data.append(name, value.replaceAll("&quot;", '"').replaceAll("&amp;", "&"));
  data.append("text", text);
  const html = await clean(await fetch(SITE, { method: "POST", body: data })), after = await open();
  const problem = html.match(/role="alert">([^<]+)</)?.[1];
  console.log(`\nформа, вписали «${text}»`);
  console.log(problem ? "  ошибка: " + problem : list(after) === list(before) ? "  не записано, а почему, форма молчит" : list(after));
}
server.kill();
