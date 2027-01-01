// JavaScript #22 · Домашнее задание · Имитация загрузки: решение
console.log("Загрузка страницы…");
setTimeout(() => console.log("Баннер показан"), 1000);

let text = "Фото загружены";
const hint = setTimeout(() => (text = "Проверьте интернет"), 1200);
setTimeout(() => clearTimeout(hint), 900);
setTimeout(() => console.log(text), 1300);

let percent = 0;
const progress = setInterval(() => {
  percent += 25;
  console.log("Загружено " + percent + "%");
  if (percent === 100) clearInterval(progress);
}, 200);
setTimeout(() => console.log("Полоска на " + percent + "%"), 1100);

function load(data, ms) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(data), ms);
  });
}
load("Фотоклуб", 1500).then((name) => console.log("Сайт: " + name));

function sendPhoto(name, size, ms) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (size > 5) reject(new Error(name + " больше 5 МБ"));
      else resolve("Отправлено: " + name);
    }, ms);
  });
}
sendPhoto("озеро", 8, 1700).catch((error) => console.log("Ошибка: " + error.message));

async function showProfile() {
  console.log("Загружаем профиль…");
  const user = await load({ name: "Айдай" }, 2000);
  console.log(`Привет, ${user.name}!`);
}
showProfile();

async function publish(name, size, ms) {
  try {
    const answer = await sendPhoto(name, size, ms);
    console.log(answer);
  } catch (error) {
    console.log("Не вышло: " + error.message);
  } finally {
    console.log("Спиннер скрыт");
  }
}
publish("закат", 5, 2200);
publish("видео", 6, 2400);

async function showPage() {
  const [friends, posts] = await Promise.all([
    load(3, 2600),
    load(2, 2800),
  ]);
  console.log("Друзей: " + friends + ", постов: " + posts);
}
showPage();

async function showLikes() {
  const likes = await load([12, 9, 10], 4000);
  const popular = likes.filter((count) => count >= 10);
  console.log("Популярных фото: " + popular.length + " из " + likes.length);
}
showLikes();

// БОНУС
async function sendAlbum() {
  const sizes = [2, 9, 5];
  let sent = 0;
  for (const size of sizes) {
    try {
      await sendPhoto("фото", size, 1500);
      sent++;
    } catch (error) {
      // большое фото пропускаем, цикл идёт дальше
    }
  }
  console.log("Альбом: отправлено " + sent + " из " + sizes.length);
}
sendAlbum();

// ОТВЕТЫ
// 1) Функция из таймера встаёт в очередь и выполняется, только когда весь обычный код закончился.
// 2) Обещание, а не пользователь: user.name будет undefined.
// 3) finally выполнится и при успехе, и при ошибке: например, чтобы убрать спиннер.
