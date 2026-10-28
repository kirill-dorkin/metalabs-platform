// JavaScript #23 · Домашнее задание · Каталог с сервера — решение
console.log(JSON.stringify({ id: 1, inStock: true }));
console.log(JSON.parse("[1, 2, 3]").length);

async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}

async function main() {
  const products = await getJSON("products.json");
  console.log(products.length);

  console.log(products.filter((p) => p.inStock).length);

  console.log(products.filter((p) => p.price < 500).map((p) => p.title).join(", "));

  console.log(products.filter((p) => p.inStock).reduce((sum, p) => sum + p.price, 0));

  const chess = products.find((p) => p.id === 3);
  console.log(chess.title + " — " + (chess.inStock ? "в наличии" : "нет в наличии"));

  const [items, categories] = await Promise.all([getJSON("products.json"), getJSON("categories.json")]);
  console.log(categories.map((c) => c + ": " + items.filter((p) => p.category === c).length).join(", "));

  try {
    await getJSON("reviews.json");
  } catch (err) {
    console.log("Ошибка загрузки: " + err.message);
  } finally {
    console.log("Загрузка завершена");
  }
}

main();

// ОТВЕТЫ
// 1) fetch возвращает Promise с ответом (статус, заголовки), а тело читается отдельно — res.json() тоже Promise.
// 2) 404 — это тоже ответ сервера, сеть работала. Проверяем res.ok (true для 200–299) и бросаем ошибку сами.
// 3) JSON — это текст: ключи в двойных кавычках, нет функций, undefined и комментариев. Объект — значение в памяти.
