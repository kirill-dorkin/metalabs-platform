// Готовый файл: включает метеостанцию, собирает сайт, открывает его три раза и выключает станцию.
import { spawn, spawnSync } from "node:child_process";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const PORT = 4210, SITE = `http://localhost:${PORT}/`;
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1" };
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));

// файл ещё не напечатан: пустой файл остановил бы сборку
const ready = (file) => readFileSync(file, "utf8").includes("export default");
if (!ready("app/page.tsx")) { console.log("Страницы ещё нет: напечатайте app/page.tsx"); process.exit(); }
for (const file of ["loading", "error"]) if (!ready(`app/${file}.tsx`)) rmSync(`app/${file}.tsx`);

if (!ready("app/Degrees.tsx")) writeFileSync("app/Degrees.tsx", "export default ({ value }: { value: number }) => <b>{value} C</b>;\n");

const station = spawn(process.execPath, ["api.mjs"], { stdio: ["ignore", "pipe", "inherit"] });
await new Promise((ok) => station.stdout.once("data", ok));
const build = spawnSync(process.execPath, [next, "build"], { env, encoding: "utf8" });
if (build.status !== 0) { console.log(build.stdout + build.stderr); station.kill(); process.exit(1); }
console.log(/○ \/\n/.test(build.stdout) ? "○ страница собрана заранее" : "ƒ страница собирается на каждое открытие");

const server = spawn(process.execPath, [next, "start", "-p", PORT], { env, stdio: "ignore" });
for (let i = 0; i < 100 && !(await fetch(SITE + "nothing").catch(() => null)); i++) await pause(200);

const text = (html) => html.replace(/<!--.*?-->/gs, "").replace(/.*?<body>|<script.*?<\/script>|<template.*?<\/template>/gs, "")
  .replace(/<button[^>]*>(.*?)<\/button>/gs, " [$1]").replace(/<\/(h1|section|p)>/g, "\n").replace(/<[^>]+>/g, " ")
  .split("\n").map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean);

for (let i = 1; i <= 3; i++) {
  const answer = await fetch(SITE), parts = [];
  for await (const part of answer.body) parts.push(Buffer.from(part));
  const first = text(parts[0].toString()), all = text(Buffer.concat(parts).toString());
  if (i > 1) { console.log(`открыли ещё раз: ${all.find((line) => line.includes("Замер")) ?? all[0]}`); continue; }
  console.log(`\nоткрыли: код ${answer.status}`);
  if (first.length < all.length) console.log("  сразу: " + first.join(" ") + "\n  через секунду:");
  for (const line of first.length < all.length ? all.slice(first.length) : all) console.log("  " + line);
}

station.kill();
await pause(100);
const answer = await fetch(SITE), alive = (await answer.text()).includes("Марс");
const code = readdirSync(".next/static/chunks").filter((file) => file.endsWith(".js")).map((file) => readFileSync(".next/static/chunks/" + file, "utf8")).join("");
console.log("\nстанцию выключили: " + (alive ? "страница прежняя" : "погоды нет"));
if (!alive) console.log(code.includes("Связь со станцией пропала") ? "  браузер покажет: Связь со станцией пропала [Позвать ещё раз]" : "  браузер покажет английскую страницу ошибки");
server.kill();
