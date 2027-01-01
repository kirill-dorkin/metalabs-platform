// Готово: рулетка под каждой собакой показывает её длину в пикселях. JavaScript вы начнёте после HTML&CSS
const ruler = new ResizeObserver((tapes) => {
  for (const { target } of tapes) target.textContent = target.offsetWidth + " px";
});
document.querySelectorAll(".tape").forEach((tape) => ruler.observe(tape));
