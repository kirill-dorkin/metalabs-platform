// Готовая часть: рисует звёзды, линии и имя. Что происходит по клику и откуда звёзды, вы пишете в main.ts.
interface Star { name: string; x: number; y: number; }
interface Point { x: number; y: number; }

// найти элемент на странице; если его нет, остановить программу с понятной ошибкой
export function $<T extends Element>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error("Нет элемента " + selector);
  return el;
}

const sky = $<HTMLDivElement>("#sky");
const starsBox = $<HTMLDivElement>("#stars");
const mineBox = $<HTMLDivElement>("#mine");
const lines = $<SVGSVGElement>("#lines");

let real: Star[] = []; // настоящие звёзды: к ним притягивается клик
let last: Point | null = null; // прошлая звезда вашего созвездия

// поставить элемент на небо: x и y это проценты от ширины и высоты неба
function put(box: HTMLElement, className: string, p: Point, text = "") {
  const el = document.createElement("div");
  el.className = className;
  el.style.left = p.x + "%";
  el.style.top = p.y + "%";
  if (p.x > 62) el.classList.add("left"); // у правого края подпись слева от звезды
  el.textContent = text;
  box.append(el);
}

// зажечь вашу звезду там, где нажали, и соединить её с прошлой
export function addStar(clientX: number, clientY: number) {
  const box = sky.getBoundingClientRect();
  const x = clientX - box.left;
  const y = clientY - box.top;
  // рядом есть звезда с сервера: берём её место и имя
  const near = real.find((s) => Math.hypot((s.x / 100) * box.width - x, (s.y / 100) * box.height - y) < 26);
  const p: Point = near ?? { x: (x / box.width) * 100, y: (y / box.height) * 100 };
  if (last) {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", last.x + "%");
    line.setAttribute("y1", last.y + "%");
    line.setAttribute("x2", p.x + "%");
    line.setAttribute("y2", p.y + "%");
    lines.append(line);
  }
  put(mineBox, "mine", p, near?.name);
  last = { x: p.x, y: p.y };
}

// написать имя созвездия вверху
export function showName(name: string) {
  $<HTMLHeadingElement>("#title").textContent = name.trim() || "Без имени";
}

// места для помех: у них нет верных x и y, поэтому ставим куда придётся
const spots: Point[] = [{ x: 7, y: 37 }, { x: 94, y: 38 }, { x: 5, y: 60 }, { x: 95, y: 57 }];

// нарисовать всё, что пришло с сервера
export function drawStars(list: Star[]) {
  starsBox.textContent = "";
  real = list.filter((s) => Number.isFinite(s.x) && Number.isFinite(s.y));
  for (const s of real) put(starsBox, "star", s);
  const noise = list.filter((s) => !real.includes(s));
  noise.forEach((s, i) => put(starsBox, "noise", spots[i % spots.length], s.name + ": x = " + s.x));
  $<HTMLParagraphElement>("#count").textContent = "Звёзды: " + real.length + ". Помехи: " + noise.length;
}

// кнопка «Стереть линии»: начать созвездие заново
$<HTMLButtonElement>("#erase").addEventListener("click", () => {
  mineBox.textContent = "";
  lines.textContent = "";
  last = null;
});
