// Node.js #1 · Домашнее задание · Утилита для JSON-файлов — решение
import { copyFile, readFile, writeFile } from "node:fs/promises";

type Product = { id: number; title: string; price: number };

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

const FILE = "products.json";
const line = (p: Product) => p.id + ". " + p.title + " — " + p.price + " сом";

function fail(message: string) {
  console.log(message);
  process.exitCode = 1;
}

async function run(args: string[]) {
  const [command, ...rest] = args;
  const list = await readJson<Product[]>(FILE, []);
  const byId = (text: string) => list.find((p) => p.id === Number(text));

  switch (command) {
    case "help":
      console.log("Команды: list, find, cheap, stats, add, price, remove, backup, csv");
      break;
    case "list":
      list.forEach((p) => console.log(line(p)));
      break;
    case "stats": {
      const avg = list.length ? Math.round(list.reduce((s, p) => s + p.price, 0) / list.length) : 0;
      console.log("Товаров: " + list.length + ", средняя цена: " + avg);
      break;
    }
    case "find":
      list.filter((p) => p.title.toLowerCase().includes((rest[0] ?? "").toLowerCase())).forEach((p) => console.log(line(p)));
      break;
    case "cheap":
      list.filter((p) => p.price <= Number(rest[0])).forEach((p) => console.log(line(p)));
      break;
    case "add": {
      const [title, priceText] = rest;
      const price = Number(priceText);
      if (!title || !(price > 0)) return fail("Нужно: add <название> <цена больше 0>");
      const id = Math.max(0, ...list.map((p) => p.id)) + 1;
      await writeJson(FILE, [...list, { id, title, price }]);
      console.log("Добавлено: " + id + ". " + title);
      break;
    }
    case "price": {
      const p = byId(rest[0]);
      if (!p) return fail("Нет товара " + rest[0]);
      const price = Number(rest[1]);
      await writeJson(FILE, list.map((x) => (x.id === p.id ? { ...x, price } : x)));
      console.log("Цена: " + p.title + " " + p.price + " → " + price);
      break;
    }
    case "remove": {
      const p = byId(rest[0]);
      if (!p) return fail("Нет товара " + rest[0]);
      await writeJson(FILE, list.filter((x) => x.id !== p.id));
      console.log("Удалено: " + p.title);
      break;
    }
    case "backup":
      await copyFile(FILE, "products.backup.json");
      console.log("Копия: products.backup.json");
      break;
    case "csv": {
      const rows = ["id,title,price", ...list.map((p) => p.id + "," + p.title + "," + p.price)];
      await writeFile("products.csv", rows.join("\n"));
      console.log("CSV: товаров " + list.length);
      const first = (await readFile("products.csv", "utf8")).split("\n")[0];
      console.log(first);
      break;
    }
    default:
      fail("Неизвестная команда: " + command);
  }
}

const args = process.argv.slice(2);
if (args.length) {
  await run(args);
} else {
  await run(["help"]);
  await run(["stats"]);
  await run(["find", "ла"]);
  await run(["cheap", "1000"]);
  await run(["add", "Колонка", "3200"]);
  await run(["price", "2", "810"]);
  await run(["price", "9", "100"]);
  await run(["remove", "3"]);
  await run(["backup"]);
  await run(["csv"]);
  await run(["list"]);
}
