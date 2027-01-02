// Готовый файл: собирает сайт, включает сервер и печатает страницы такими, какими их получает поиск, без JavaScript.
import { spawn, spawnSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";

const PORT = 4209;
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1" };

// страница ещё не напечатана: пустой файл остановил бы сборку
for (const file of ["page.tsx", "rules/page.tsx", "memes/[id]/page.tsx", "not-found.tsx"])
  if (!readFileSync("app/" + file, "utf8").includes("export default")) rmSync("app/" + file);

const build = spawnSync(process.execPath, [next, "build"], { env, encoding: "utf8" });
if (build.status !== 0) { console.log(build.stdout + build.stderr); process.exit(1); }

const server = spawn(process.execPath, [next, "start", "-p", PORT], { env, stdio: "ignore" });
const get = (path) => fetch(`http://localhost:${PORT}${path}`).catch(() => null);
for (let i = 0; i < 100 && !(await get("/")); i++) await new Promise((ok) => setTimeout(ok, 200));

const bare = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
for (const path of ["/", "/rules", "/memes/cat", "/memes/ufo", "/cafe"]) {
  const answer = await get(path), html = (await answer.text()).replace(/<!--.*?-->/gs, "");
  const body = html.replace(/.*?<body>|<script.*?<\/script>|<style.*?<\/style>/gs, "");
  console.log(`${path}  → ${answer.status}`);
  console.log("  вкладка: " + html.match(/<title>(.*?)<\/title>/)[1]);
  const lines = body.replace(/<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gs, (_, to, text) => `${bare(text)} (${to})\n`)
    .replace(/<header>(.*?)<\/header>/gs, (_, text) => "шапка: " + bare(text) + "\n")
    .split(/\n|<\/(?:h1|h2|p|b)>/).map(bare).filter(Boolean);
  for (const line of lines.length ? lines : ["(текст страницы 404 допишет браузер)"]) console.log("  " + line);
  console.log("");
}
server.kill();
