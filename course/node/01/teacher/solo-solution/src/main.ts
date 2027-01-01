// Node.js #1 · Самостоятельно · Журнал расходов — решение
import { copyFile, readFile, writeFile } from "node:fs/promises";

type Expense = { id: number; title: string; amount: number; category: string };

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw e;
  }
}

async function writeJson(file: string, data: unknown) {
  await writeFile(file, JSON.stringify(data, null, 2));
}

const FILE = "work.json";

async function run(args: string[]) {
  const [command, ...rest] = args;
  const list = await readJson<Expense[]>(FILE, []);

  if (command === "total") {
    console.log("Всего: " + list.reduce((s, e) => s + e.amount, 0) + " сом");
  } else if (command === "by-category") {
    const sums: Record<string, number> = {};
    for (const e of list) sums[e.category] = (sums[e.category] ?? 0) + e.amount;
    for (const category in sums) console.log(category + ": " + sums[category]);
  } else if (command === "add") {
    const [title, amountText, category] = rest;
    const amount = Number(amountText);
    if (!(amount > 0)) {
      console.log("Сумма должна быть больше 0");
      process.exitCode = 1;
      return;
    }
    const id = Math.max(0, ...list.map((e) => e.id)) + 1;
    await writeJson(FILE, [...list, { id, title, amount, category }]);
    console.log("Добавлено: " + title + " — " + amount + " сом");
  } else if (command === "max") {
    const max = list.reduce((a, b) => (b.amount > a.amount ? b : a));
    console.log("Самый большой: " + max.title + " — " + max.amount + " сом");
  } else if (command === "report") {
    const lines = list.map((e) => e.title + " — " + e.amount + " сом (" + e.category + ")");
    await writeFile("report.txt", lines.join("\n"));
    console.log("Отчёт: report.txt, строк: " + lines.length);
  } else {
    console.log("Неизвестная команда: " + command);
  }
}

const args = process.argv.slice(2);
if (args.length) {
  await run(args);
} else {
  await copyFile("expenses.json", FILE);
  await run(["total"]);
  await run(["by-category"]);
  await run(["add", "Автобус", "20", "транспорт"]);
  await run(["add", "Ошибка", "-5", "еда"]);
  await run(["max"]);
  await run(["report"]);
  await run(["total"]);
}
