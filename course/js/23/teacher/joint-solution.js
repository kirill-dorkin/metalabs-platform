// JavaScript #23 · Вместе · Меню кафе с сервера — решение
const booking = { guest: "Айгуль", table: 4 };
console.log(JSON.stringify(booking));

const samsa = JSON.parse('{"name":"Самса","price":90}');
console.log(samsa.name, samsa.price);

async function main() {
  const res = await fetch("cafe.json");
  console.log(res.status);

  const cafe = await res.json();
  console.log(cafe.name + ": " + (cafe.open ? "открыто" : "закрыто"));

  const menuRes = await fetch("menu.json");
  const menu = await menuRes.json();
  console.log(menu.length);

  const hot = menu.filter((d) => d.category === "горячее");
  console.log(hot.map((d) => d.name).join(", "));

  const drinks = menu.filter((d) => d.category === "напитки");
  console.log(drinks.map((d) => d.name + " — " + d.price + " сом").join(", "));

  async function getJSON(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error("HTTP " + res.status);
    return await res.json();
  }
  try {
    const desserts = await getJSON("desserts.json");
    console.log(desserts.length);
  } catch (error) {
    console.log("Десертов нет: " + error.message);
  }
}

main();
