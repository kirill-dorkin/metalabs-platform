// Готово. На сайте курса проект открыт в рамке, и этот файл сам подставляет в неё картинки по вашим путям.
// В скачанном проекте он не нужен и ничего не делает.
if (!String(fetch).includes("native code")) {
  const picture = async (path) => "data:image/svg+xml," + encodeURIComponent(await (await fetch(path)).text()).replace(/'/g, "%27");

  document.querySelectorAll("img").forEach(async (img) => { img.src = await picture(img.getAttribute("src")); });

  document.querySelectorAll("style").forEach(async (style) => {
    let css = style.textContent;
    for (const [, path] of css.matchAll(/url\("(img\/[^"]+)"\)/g)) css = css.replace(path, await picture(path));
    style.textContent = css;
  });
}
