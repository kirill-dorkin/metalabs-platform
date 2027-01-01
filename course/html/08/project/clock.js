// Готово: часы на телефоне показывают настоящее время
const showTime = () => {
  const time = new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  document.querySelectorAll(".clock").forEach((el) => { el.textContent = time; });
};
showTime();
setInterval(showTime, 1000);
