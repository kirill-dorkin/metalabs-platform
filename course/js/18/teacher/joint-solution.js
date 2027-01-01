// JavaScript #18 · Практика · Меню из массива: решение
const menu = [
  { name: "Чай", price: 180 },
  { name: "Кофе", price: 250 },
  { name: "Какао", price: 220 },
];
const list = document.querySelector("#menu");
console.log(menu.length);

const li = document.createElement("li");
li.textContent = "Тест";
console.log(li.tagName, li.textContent);
console.log(list.querySelectorAll("li").length);

list.append(li);
console.log(list.querySelectorAll("li").length);
li.remove();
console.log(list.querySelectorAll("li").length);

const renderItem = (item) => {
  const row = document.createElement("li");
  const text = document.createElement("span");
  text.textContent = item.name + " — " + item.price + " сом";
  row.append(text);
  const del = document.createElement("button");
  del.textContent = "✕";
  del.className = "del";
  del.addEventListener("click", () => {
    row.remove();
    console.log("Удалено: " + item.name);
  });
  row.append(del);
  list.append(row);
};
menu.forEach(renderItem);
console.log(list.querySelectorAll("li").length);
console.log(list.querySelector("li span").textContent);

const totalEl = document.querySelector("#total");
const updateTotal = () => {
  let sum = 0;
  menu.forEach((item) => {
    sum += item.price;
  });
  totalEl.textContent = "Итого: " + sum + " сом";
};
updateTotal();
console.log(totalEl.textContent);

document.querySelector("#add").addEventListener("click", () => {
  const item = { name: "Круассан", price: 120 };
  menu.push(item);
  renderItem(item);
  updateTotal();
  console.log(list.querySelectorAll("li").length, totalEl.textContent);
});

document.querySelector("#clear").addEventListener("click", () => {
  list.innerHTML = "";
  console.log(list.querySelectorAll("li").length);
});
