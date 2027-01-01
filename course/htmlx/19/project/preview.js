// Готово. На сайте курса проект открыт в рамке, и этот файл сам подставляет в неё картинки по путям из src.
// В скачанном проекте он не нужен и ничего не делает.
if (!String(fetch).includes("native code")) {
  document.querySelectorAll("img").forEach(async (img) => {
    const picture = await (await fetch(img.getAttribute("src"))).text();
    img.src = "data:image/svg+xml," + encodeURIComponent(picture);
  });
}
