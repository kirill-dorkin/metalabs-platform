// JavaScript #23 · Домашнее задание · Каталог с сервера: решение
const review = { product: "Uno", stars: 5 };
console.log(JSON.stringify(review));

const delivery = JSON.parse('{"city":"Ош","price":200}');
console.log(delivery.city + ": доставка " + delivery.price + " сом");

async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("HTTP " + res.status);
  return await res.json();
}

async function main() {
  const products = await getJSON("products.json");
  console.log("Товаров: " + products.length);

  const inStock = products.filter((p) => p.inStock);
  console.log("В наличии: " + inStock.length);

  const cheap = products.filter((p) => p.price < 500);
  console.log(cheap.map((p) => p.title + " " + p.price).join(", "));

  const stockSum = inStock.reduce((sum, p) => sum + p.price, 0);
  console.log("На складе: " + stockSum + " сом");

  const [categories, cart] = await Promise.all([
    getJSON("categories.json"),
    getJSON("cart.json"),
  ]);
  for (const c of categories) {
    const prices = products.filter((p) => p.category === c).map((p) => p.price);
    console.log(c + ": от " + Math.min(...prices) + " сом");
  }

  try {
    await getJSON("reviews.json");
  } catch (error) {
    console.log("Отзывов пока нет (" + error.message + ")");
  } finally {
    console.log("Загрузка завершена");
  }

  let total = delivery.price;
  for (const item of cart) {
    const product = products.find((p) => p.id === item.id);
    total += product.price * item.qty;
  }
  console.log("К оплате: " + total + " сом");

  const order = { city: delivery.city, items: cart, total: total };
  const options = {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(order),
  };
  console.log(options.method);
  console.log(options.body);

  // БОНУС · есть ли товар №3
  const chess = products.find((p) => p.id === 3);
  console.log(chess.title + ": " + (chess.inStock ? "в наличии" : "нет в наличии"));
}

main();

// ОТВЕТЫ
// 1) fetch возвращает Promise с ответом (код, заголовки), а тело читается отдельно: res.json() тоже Promise.
// 2) 404 это тоже ответ сервера, сеть работала. Проверяем res.ok (true для 200–299) и бросаем ошибку сами.
// 3) JSON это текст: ключи в двойных кавычках, нет функций, undefined и комментариев. Объект это значение в памяти.

// СВОЁ ЗАДАНИЕ (внутри main, после шага 10)
// try {
//   const res = await fetch("https://jsonplaceholder.typicode.com/posts", options);
//   if (!res.ok) throw new Error("HTTP " + res.status);
//   const saved = await res.json();
//   console.log(res.status, saved.id);
// } catch (error) {
//   console.log("Заказ не отправлен: " + error.message);
// }
