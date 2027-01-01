// Счётчик готов: сколько клеток React нарисовал заново за один раз
let drawn = 0;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function count(cell: HTMLElement | null) {
  drawn += 1;
  if (!calm) cell?.animate([{ transform: "scale(0.6)" }, { transform: "scale(1)" }], { duration: 260, easing: "ease-out" });
}

export function take() {
  const all = drawn;
  drawn = 0;
  return all;
}

// Ведут ли сейчас по ковру мышкой или пальцем
export const hand = { down: false };
