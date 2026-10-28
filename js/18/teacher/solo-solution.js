// JavaScript #18 · Самостоятельно · Список гостей — решение
const guests = ["Айдай", "Бекзат", "Чынара"];
console.log(guests.length);

const list = document.querySelector("#guests");
const countEl = document.querySelector("#count");
const input = document.querySelector("#guest");
const addGuest = document.querySelector("#addGuest");

const updateCount = () => {
  countEl.textContent = "Гостей: " + list.querySelectorAll("li").length;
};

const renderGuest = (name) => {
  const li = document.createElement("li");
  li.textContent = name;
  li.addEventListener("dblclick", () => {
    li.remove();
    updateCount();
    console.log("Ушёл: " + name);
  });
  list.append(li);
};
guests.forEach(renderGuest);
console.log(list.querySelectorAll("li").length);

updateCount();
console.log(countEl.textContent);

addGuest.addEventListener("click", () => {
  const name = input.value.trim();
  if (!name) {
    console.log("Введите имя");
    return;
  }
  guests.push(name);
  renderGuest(name);
  updateCount();
  input.value = "";
  console.log("Добавлен: " + name);
});

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") addGuest.click();
});
