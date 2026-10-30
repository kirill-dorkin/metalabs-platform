// JavaScript #19 · Домашнее задание · Магазин с количеством — решение
const products = [
  { id: 1, name: "Наушники", price: 1990 },
  { id: 2, name: "Чехол", price: 490 },
  { id: 3, name: "Зарядка", price: 890 },
];
let cart = [];
let discount = 0;
const catalog = document.querySelector("#catalog");
const cartList = document.querySelector("#cart");
const totalEl = document.querySelector("#total");
console.log(products.length);

const getTotal = () => {
  let sum = 0;
  cart.forEach((item) => {
    sum += item.price * item.qty;
  });
  return Math.round(sum - sum * discount / 100);
};

const renderCatalog = () => {
  catalog.innerHTML = "";
  products.forEach((p) => {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = "<h3>" + p.name + "</h3><p>" + p.price + " сом</p>";
    const btn = document.createElement("button");
    btn.textContent = "В корзину";
    btn.addEventListener("click", () => addToCart(p));
    card.append(btn);
    catalog.append(card);
  });
};

const renderCart = () => {
  cartList.innerHTML = "";
  cart.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item.name + " ×" + item.qty;
    const minus = document.createElement("button");
    minus.textContent = "−";
    minus.addEventListener("click", () => decrease(item));
    li.append(minus);
    cartList.append(li);
  });
  totalEl.textContent = "Итого: " + getTotal() + " сом";
  console.log(totalEl.textContent);
};

const addToCart = (product) => {
  const found = cart.find((item) => item.id === product.id);
  if (found) {
    found.qty++;
    console.log(found.name + " ×" + found.qty);
  } else {
    cart.push({ ...product, qty: 1 });
    console.log(product.name + " ×1");
  }
  renderCart();
};

const decrease = (item) => {
  item.qty--;
  if (item.qty === 0) {
    cart = cart.filter((x) => x.id !== item.id);
  }
  console.log(item.name + " ×" + item.qty);
  renderCart();
};

document.querySelector("#apply").addEventListener("click", () => {
  const code = document.querySelector("#promo").value.trim();
  if (code === "SALE10") {
    discount = 10;
    console.log("Промокод применён");
  } else {
    console.log("Неверный промокод");
  }
  renderCart();
});

renderCatalog();
console.log(document.querySelectorAll(".card").length);
renderCart();

// ОТВЕТЫ
// 1) Страница не знает об изменении массива; render рисует новое состояние.
// 2) Иначе старые пункты останутся и всё задвоится.
// 3) Массив — источник правды: при следующем render удалённый li вернётся, если запись осталась в данных.
