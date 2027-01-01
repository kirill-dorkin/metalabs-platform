// Node.js #1 · Домашнее задание · Утилита для JSON-файлов: решение
import { copyFile, readFile, writeFile } from "node:fs/promises";
import { line, scenario, type Product } from "./shop";

// шаг 1
async function readJson<T>(file: string, empty: T): Promise<T> {
  try {
    const text = await readFile(file, "utf8");
    return JSON.parse(text);
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code;
    if (code === "ENOENT") return empty;
    throw e;
  }
}

const catalog = await readJson<Product[]>("products.json", []);
const archive = await readJson<Product[]>("archive.json", []);
console.log("В каталоге: " + catalog.length + ", в архиве: " + archive.length);

// шаг 4
async function writeJson(file: string, data: unknown) {
  await writeFile(file, JSON.stringify(data, null, 2));
}

// шаг 3
function fail(text: string) {
  console.log(text);
  process.exitCode = 1;
}

// шаги 2, 4, 5 и 6
async function run(args: string[]) {
  const [command, ...words] = args;
  const list = await readJson<Product[]>("shop.json", []);

  if (command === "list") {
    list.forEach((p) => console.log(line(p)));
  } else if (command === "price") {
    const product = list.find((p) => p.id === Number(words[0]));
    const price = Number(words[1]);
    if (!product) {
      fail("Нет товара " + words[0]);
    } else if (!(price > 0)) {
      fail("Цена должна быть больше 0");
    } else {
      console.log(product.title + ": было " + product.price + ", стало " + price);
      product.price = price;
      await writeJson("shop.json", list);
    }
  } else if (command === "csv") {
    const rows = list.map((p) => [p.id, p.title, p.price].join(","));
    await writeFile("prices.csv", ["id,title,price", ...rows].join("\n"));
    console.log(await readFile("prices.csv", "utf8"));
  } else if (command === "remove" || command === "find") {
    await bonus(list, args);
  } else {
    fail("Нет команды: " + command);
  }
}

// шаг 3: слова из терминала или сценарий
const args = process.argv.slice(2);
if (args.length > 0) {
  await run(args);
} else {
  await copyFile("products.json", "shop.json");
  for (const words of scenario) await run(words);
}

// ── БОНУС ──
async function bonus(list: Product[], [command, word = ""]: string[]) {
  if (command === "remove") {
    const product = list.find((p) => p.id === Number(word));
    if (!product) return fail("Нет товара " + word);
    await writeJson("shop.json", list.filter((p) => p !== product));
    console.log("Удалено: " + product.title);
  } else {
    const found = list.filter((p) => p.title.toLowerCase().includes(word.toLowerCase()));
    found.forEach((p) => console.log(line(p)));
    if (found.length === 0) console.log("Ничего не найдено");
  }
}
