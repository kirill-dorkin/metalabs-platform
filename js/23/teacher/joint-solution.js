// JavaScript #23 · Вместе · Меню кафе с сервера — решение
console.log(JSON.stringify({ name: "Чай", price: 60 }));

const coffee = JSON.parse('{"name":"Кофе","price":250}');
console.log(coffee.price);

async function main() {
  const res = await fetch("cafe.json");
  console.log(res.status);

  const cafe = await res.json();
  console.log(cafe.name, cafe.hours);

  const menu = await (await fetch("menu.json")).json();
  console.log(menu.length);

  console.log(menu.map((d) => d.name).join(", "));

  const drinks = menu.filter((d) => d.category === "напитки");
  console.log(drinks.map((d) => d.name + " — " + d.price + " сом").join(", "));

  try {
    const r = await fetch("prices.json");
    if (!r.ok) throw new Error("Ошибка " + r.status);
  } catch (err) {
    console.log("Не удалось: " + err.message);
  }
}

main();
