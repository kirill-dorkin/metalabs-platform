import "./style.css";
import { $, addStar, drawStars, showName } from "./view";

// ▸ 1
const sky = document.querySelector<HTMLDivElement>("#sky");
if (!sky) throw new Error("Нет неба");
sky.addEventListener("click", (e: MouseEvent) => {
  addStar(e.clientX, e.clientY);
});
// ◂

// ▸ 2
const form = $<HTMLFormElement>("#form");
const input = $<HTMLInputElement>("#name");
form.addEventListener("submit", (e: SubmitEvent) => {
  e.preventDefault();
  showName(input.value);
});
// ◂

// ▸ 3
interface Star {
  name: string;
  x: number;
  y: number;
}
let stars: Star[] = [];
async function showSky(file: string): Promise<void> {
  const res = await fetch(file);
  if (!res.ok) throw new Error("HTTP " + res.status);
  stars = await res.json();
  drawStars(stars);
}
showSky("/winter.json");
// ◂

// ▸ 4
function isStar(value: unknown): value is Star {
  if (typeof value !== "object" || value === null) return false;
  const s = value as Partial<Star>;
  return typeof s.name === "string"
    && typeof s.x === "number" && typeof s.y === "number";
}
$("#clean").addEventListener("click", () => {
  drawStars(stars.filter(isStar));
});
// ◂
