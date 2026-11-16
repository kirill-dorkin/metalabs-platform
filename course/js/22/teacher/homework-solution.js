// JavaScript #22 · Домашнее задание · Имитация загрузки — решение
console.log("Загрузка страницы…");
setTimeout(() => console.log("Баннер показан"), 1000);

console.log("A");
setTimeout(() => console.log("B"), 0);
console.log("C");

let percent = 0;
const timer = setInterval(() => {
  percent += 25;
  console.log("Загружено " + percent + "%");
  if (percent === 100) clearInterval(timer);
}, 300);

function loadUser() {
  return new Promise((resolve) => setTimeout(() => resolve({ name: "Айдай" }), 1500));
}
loadUser().then((user) => console.log("Пользователь: " + user.name));

function loadPosts(ms) {
  return new Promise((resolve, reject) => setTimeout(() => reject(new Error("Сервер недоступен")), ms));
}
loadPosts(1700).catch((error) => console.log("Ошибка: " + error.message));

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function showProfile() {
  await wait(500);
  const user = await loadUser();
  console.log(`Привет, ${user.name}!`);
}
showProfile();

async function loadFeed() {
  try {
    await loadPosts(2200);
  } catch (error) {
    console.log("Лента: " + error.message);
  } finally {
    console.log("Спиннер скрыт");
  }
}
loadFeed();

async function loadAll() {
  const [user, posts] = await Promise.all([loadUser(), wait(2500).then(() => ["пост 1", "пост 2"])]);
  console.log(user.name + ": " + posts.length + " поста");
}
loadAll();

async function steps() {
  await wait(3000);
  for (const step of ["HTML", "CSS", "JS"]) {
    await wait(500);
    console.log(step + " ✓");
  }
}
steps();

setTimeout(() => console.log("Готово ✓"), 5000);

// ОТВЕТЫ
// 1) Функция из таймера встаёт в очередь и выполняется только когда весь текущий код закончился (стек пуст).
// 2) Promise в состоянии pending, а не объект пользователя — user.name будет undefined.
// 3) finally выполнится и при успехе, и при ошибке — например, спрятать спиннер.
