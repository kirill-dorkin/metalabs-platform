// Готово. На сайте курса проект открыт в рамке, и якорь увёл бы из неё на другой адрес. Этот файл открывает сундук
// и закрывает его сам. В скачанном проекте он не нужен и ничего не делает: там якоря работают без него.
if (!String(fetch).includes("native code")) {
  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    event.preventDefault();
    location.hash = link.getAttribute("href");
  });
}
