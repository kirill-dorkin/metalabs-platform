// JavaScript #22 · Самостоятельно · Запуск ракеты — решение
console.log("Подготовка");
setTimeout(() => console.log("Старт!"), 2000);

let count = 3;
const timer = setInterval(() => {
  console.log(count);
  count--;
  if (count === 0) clearInterval(timer);
}, 500);

function checkFuel() {
  return new Promise((resolve) => setTimeout(() => resolve("Топливо: 100%"), 300));
}
checkFuel().then((result) => console.log(result));

function checkWeather() {
  return new Promise((resolve, reject) => setTimeout(() => reject(new Error("Ветер")), 700));
}
checkWeather().catch((error) => console.log("Отмена: " + error.message));

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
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
  } catch (error) {
    console.log("Перенос: " + error.message);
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
