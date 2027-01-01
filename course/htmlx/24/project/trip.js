// Готово. Пишет дату на языке страницы из lang и рисует над приглашением такую же вкладку, какую покажет браузер.
const lang = document.documentElement.lang || "en";
const day = document.querySelector(".day");
const date = new Date(day.dateTime + "T12:00");
// Кыргызских дат в Chrome нет: месяцы пишутся как по-русски, дни недели даём сами
const week = ["жекшемби", "дүйшөмбү", "шейшемби", "шаршемби", "бейшемби", "жума", "ишемби"];
const write = (tag, text) => {
  const line = document.createElement(tag);
  line.textContent = text;
  day.append(line);
};
const word = (options) => new Intl.DateTimeFormat(lang === "ky" ? "ru" : lang, options).format(date);
write("b", word({ month: "long" }));
write("strong", date.getDate());
write("span", lang === "ky" ? week[date.getDay()] : word({ weekday: "long" }));

const tab = document.createElement("div");
tab.className = "tab";
tab.append(document.createElement("i"), document.title);
document.body.prepend(tab);

// На сайте курса проект открыт в рамке, и картинку по вашему пути достаёт fetch. Скачанному проекту хватает самого пути
const address = async (path) => String(fetch).includes("native code")
  ? path
  : "data:image/svg+xml," + encodeURIComponent(await (await fetch(path)).text()).replace(/'/g, "%27");

const icon = document.querySelector('link[rel="icon"]');
if (icon) address(icon.getAttribute("href")).then((url) => {
  tab.firstChild.style.backgroundImage = `url("${url}")`;
  tab.classList.add("on");
});
document.querySelectorAll("img").forEach(async (img) => { img.src = await address(img.getAttribute("src")); });
