// Готовая часть: продукты и функции, которые рисуют стакан, чек и кнопки
const strawberry = { name: "Клубника", price: 60, picture: "🍓", color: "#f0476a" };
const cherry = { name: "Вишня", price: 55, picture: "🍒", color: "#a8174a" };
const blueberry = { name: "Голубика", price: 80, picture: "🫐", color: "#5d4fb8" };
const mango = { name: "Манго", price: 90, picture: "🥭", color: "#ff9f1c" };
const kiwi = { name: "Киви", price: 70, picture: "🥝", color: "#93c83e" };
const banana = { name: "Банан", price: 50, picture: "🍌", color: "#ffdf5e" };
const milk = { name: "Сливки", price: 40, picture: "🥛", color: "#fff4e0" };
const chocolate = { name: "Шоколад", price: 65, picture: "🍫", color: "#74432a" };
const products = [strawberry, cherry, blueberry, mango, kiwi, banana, milk, chocolate];
const toppings = { "мята": "🌿", "вишня": "🍒", "лимон": "🍋" };

const sipButton = document.querySelector("#sip");
let count = 0;

function showText(message) {
  document.querySelector("#text").textContent = message;
}

// название напитка и украшение на краю стакана
function showTitle(title, topping) {
  document.querySelector("#title").textContent = title;
  document.querySelector("#topping").textContent = toppings[topping] || "";
  showText("Украшение: " + topping);
}

// слои стакана: первый в массиве лежит сверху
function showGlass(mix) {
  document.querySelector("#layers").innerHTML = mix.map((item, i) => {
    const isNew = i < mix.length - count;
    return `<div class="layer ${isNew ? "new" : ""}" style="background: ${item.color}">${item.picture}</div>`;
  }).join("");
  document.querySelector("#total").textContent = mix.reduce((s, item) => s + item.price, 0) + " сом";
  count = mix.length;
  sipButton.disabled = count === 0 || !sipButton.dataset.ready;
}

function showList(lines) {
  document.querySelector("#list").innerHTML = lines.map((line) => `<li>${line}</li>`).join("");
}

// кнопки продуктов: клик отдаёт ваш продукт в функцию action
function onChoose(action) {
  document.querySelectorAll("#products button").forEach((button, i) => {
    button.disabled = false;
    button.addEventListener("click", () => {
      showText("Добавили: " + products[i].name);
      action(products[i]);
    });
  });
}

// кнопка по селектору: включает её и по клику вызывает action
function onButton(selector, action) {
  const button = document.querySelector(selector);
  button.dataset.ready = "yes";
  button.disabled = button === sipButton && count === 0;
  button.addEventListener("click", action);
}

document.querySelector("#products").innerHTML = products.map((item) => `<button disabled style="--color: ${item.color}"><span>${item.picture}</span>${item.name}</button>`).join("");
