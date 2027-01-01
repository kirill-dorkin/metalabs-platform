// JavaScript #22 · Практика урока · Заказ в кафе с ожиданием: решение
console.log("Заказ принят");
setTimeout(() => console.log("Кофе готов"), 1000);
console.log("Ждём кофе…");

setTimeout(() => console.log("Чек напечатан"), 0);
console.log("Касса свободна");

let count = 3;
const timer = setInterval(() => {
  console.log("Осталось " + count);
  count--;
  if (count === 0) clearInterval(timer);
}, 400);

function makeCoffee() {
  return new Promise((resolve) => {
    setTimeout(() => resolve("Латте"), 1500);
  });
}
makeCoffee().then((drink) => console.log("Получили: " + drink));

function pay(sum) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (sum < 250) reject(new Error("Не хватает денег"));
      else resolve("Оплачено");
    }, 2000);
  });
}
pay(200).catch((error) => console.log("Ошибка: " + error.message));

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function serve() {
  console.log("Несём заказ…");
  await wait(2500);
  console.log("Приятного аппетита!");
}
serve();

async function checkout() {
  await wait(1000);
  try {
    const res = await pay(100);
    console.log(res);
  } catch (error) {
    console.log("Не оплачено: " + error.message);
  }
}
checkout();

const cook = (name, ms) => wait(ms).then(() => name);
async function lunch() {
  const dishes = await Promise.all([cook("Плов", 3000), cook("Чай", 3200)]);
  console.log(dishes.join(" + "));
}
lunch();
