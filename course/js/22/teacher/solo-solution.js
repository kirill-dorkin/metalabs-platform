// JavaScript #22 · Самостоятельно · Запуск ракеты — решение
console.log("Подготовка");
setTimeout(() => console.log("Старт!"), 2000);

let count = 3;
const id = setInterval(() => {
  console.log(count);
  count--;
  if (count === 0) clearInterval(id);
}, 500);

function checkFuel() {
  return new Promise((resolve) => setTimeout(() => resolve("Топливо: 100%"), 300));
}
checkFuel().then((r) => console.log(r));

function checkWeather() {
  return new Promise((resolve, reject) => setTimeout(() => reject(new Error("Ветер")), 700));
}
checkWeather().catch((e) => console.log("Отмена: " + e.message));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function launch() {
  console.log("Системы проверяются");
  await wait(2500);
  console.log("Полёт нормальный");
}
launch();

async function safeLaunch() {
  await wait(2800);
  try {
    await checkWeather();
  } catch (e) {
    console.log("Перенос: " + e.message);
  }
}
safeLaunch();

async function systems() {
  const parts = await Promise.all([wait(1000).then(() => "двигатель"), wait(1800).then(() => "связь")]);
  console.log("Готово: " + parts.join(", "));
}
systems();

async function stages() {
  await wait(3000);
  console.log("Ступень 1");
  await wait(1000);
  console.log("Ступень 2");
}
stages();
