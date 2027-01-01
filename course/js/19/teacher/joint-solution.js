// JavaScript #19 · Практика урока · Каталог и корзина — решение
// 1. данные и состояние
const products = [
  { id: 1, name: "Чай", price: 180, cat: "drinks" },
  { id: 2, name: "Кофе", price: 250, cat: "drinks" },
  { id: 3, name: "Круассан", price: 120, cat: "food" },
  { id: 4, name: "Сэндвич", price: 290, cat: "food" },
];
let cart = [];
let filter = "all";
// 2. элементы
const catalog = document.querySelector("#catalog");
const cartList = document.querySelector("#cart");
const totalEl = document.querySelector("#total");
const countEl = document.querySelector("#count");
console.log(products.length);

// 3. помощники
const getTotal = () => {
  let sum = 0;
  cart.forEach((p) => {
    sum += p.price;
  });
  return sum;
};

// 4. отрисовка
const renderCatalog = () => {
  catalog.innerHTML = "";
  products
    .filter((p) => filter === "all" || p.cat === filter)
    .forEach((p) => {
      const card = document.createElement("article");
      card.className = "card";
      const title = document.createElement("h3");
      title.textContent = p.name;
      const price = document.createElement("p");
      price.textContent = p.price + " сом";
      const btn = document.createElement("button");
      btn.textContent = "В корзину";
      btn.addEventListener("click", () => addToCart(p));
      card.append(title, price, btn);
      catalog.append(card);
    });
};

const renderCart = () => {
  cartList.innerHTML = "";
  cart.forEach((p, index) => {
    const li = document.createElement("li");
    li.textContent = p.name + " — " + p.price;
    const del = document.createElement("button");
    del.textContent = "✕";
    del.addEventListener("click", () => {
      cart = cart.filter((item, i) => i !== index);
      renderCart();
      console.log("Удалено: " + p.name + ", итого " + getTotal());
    });
    li.append(del);
    cartList.append(li);
  });
  totalEl.textContent = "Итого: " + getTotal() + " сом";
  countEl.textContent = cart.length;
};

// 5. действия
const addToCart = (p) => {
  cart.push(p);
  renderCart();
  console.log(p.name + " → " + cart.length + " шт., " + getTotal() + " сом");
};

// 6. события
const filterButtons = document.querySelectorAll(".filters button");
filterButtons.forEach((b) => {
  b.addEventListener("click", (event) => {
    filter = event.target.dataset.cat;
    filterButtons.forEach((x) => x.classList.toggle("on", x === event.target));
    renderCatalog();
    console.log(filter + ": " + document.querySelectorAll(".card").length);
  });
});

document.querySelector("#clear").addEventListener("click", () => {
  cart = [];
  renderCart();
  console.log("Корзина пуста: " + (cart.length === 0));
});

// 7. первый запуск
renderCatalog();
console.log(document.querySelectorAll(".card").length);
renderCart();
console.log(totalEl.textContent);
