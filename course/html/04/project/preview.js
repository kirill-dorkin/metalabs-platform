// Готово. На сайте курса проект открыт в рамке, и браузер не ходит из неё по файлам. Этот файл делает это за него:
// открывает вторую страницу и картинки по вашим путям. В скачанном проекте он не нужен и ничего не делает.
if (!String(fetch).includes("native code")) {
  let now = "index.html";
  const find = (path) => new URL(path, "https://site/" + now).pathname.slice(1);
  const read = async (path) => (await fetch(find(path))).text();

  const showImages = () => document.querySelectorAll("img").forEach(async (img) => {
    img.src = "data:image/svg+xml," + encodeURIComponent(await read(img.getAttribute("src")));
  });

  document.addEventListener("click", async (event) => {
    const link = event.target.closest("a");
    if (!link) return;
    const path = link.getAttribute("href");
    const page = new DOMParser().parseFromString(await read(path), "text/html");
    if (!page.body.textContent.trim()) return; // вторая страница ещё не написана: остаёмся здесь
    now = find(path);
    document.body.innerHTML = page.body.innerHTML;
    scrollTo(0, 0);
    showImages();
  });
  showImages();
}
