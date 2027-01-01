// Готовая часть: рисует роботов, оружие и кнопки. Классы и бой вы пишете в main.ts.
type Side = "left" | "right";
interface WeaponView { name: string; hit(): number }
interface RobotView { name: string; weapon: WeaponView; readonly health: number }

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const say = (text: string) => { find("#status").textContent = text; };
const other = (side: Side): Side => (side === "left" ? "right" : "left");

const robots: Partial<Record<Side, RobotView>> = {};
const fresh: Partial<Record<Side, RobotView>> = {}; // какими роботы были до боя: нужно для реванша
let turn: Side = "left";

// рисунок робота один, он лежит в index.html: ставим его на обе стороны
const drawing = find("#robot") as HTMLTemplateElement;
for (const side of ["left", "right"]) find(`#${side} .stand`).append(drawing.content.cloneNode(true));

// у незнакомого оружия свой рисунок: ракетница
const picture = (name: string) => (document.getElementById("w-" + name) ? "#w-" + name : "#w-other");

// запустить движение заново, даже если прошлое не закончилось
function play(element: HTMLElement, name: string) {
  element.classList.remove("shoot", "swing", "shake", "miss");
  void element.offsetWidth;
  element.classList.add(name);
}

// карточка оружия внизу: нажали, и видно, какой вышел урон
export function showWeapon(weapon: WeaponView) {
  const card = document.createElement("button");
  card.className = "weapon";
  card.innerHTML = `<svg aria-hidden="true"><use href="${picture(weapon.name)}" /></svg><span><b></b><i>Проверить</i></span>`;
  card.querySelector("b")!.textContent = weapon.name;
  card.addEventListener("click", () => { card.querySelector("i")!.textContent = "Урон " + weapon.hit(); });
  const slot = document.querySelector("#weapons .slot");
  if (slot) slot.replaceWith(card);
  else find("#weapons").append(card);
  const box = card.querySelector("use")!.getBBox(); // рисунок по центру карточки, какого бы размера он ни был
  card.querySelector("svg")!.setAttribute("viewBox", [box.x, box.y, box.width, box.height].join(" "));
  say("Проверьте оружие");
}

// поставить робота на арену
export function showRobot(side: Side, robot: RobotView) {
  robots[side] = robot;
  fresh[side] = { ...robot };
  const box = find("#" + side);
  box.classList.add("ready");
  box.querySelector(".name")!.textContent = robot.name;
  box.querySelector(".gun")!.setAttribute("href", picture(robot.weapon.name));
  drawHealth(side);
  const enemy = robots[other(side)];
  say(enemy ? "Роботы готовы" : robot.name + " ждёт соперника");
}

function drawHealth(side: Side) {
  const robot = robots[side];
  if (!robot) return;
  find(`#${side} .hp`).textContent = String(robot.health);
  find(`#${side} .bar i`).style.width = robot.health + "%";
}

// показать здоровье после удара и передать ход
export function showHealth() {
  const enemy = other(turn), number = find(`#${enemy} .hp`);
  const before = Number(number.textContent);
  drawHealth("left");
  drawHealth("right");
  const lost = before - Number(number.textContent);
  find(`#${turn} .pop`).textContent = "";
  find(`#${enemy} .pop`).textContent = lost ? "-" + lost : "Мимо!";
  play(find("#" + turn), robots[turn]?.weapon.name === "Молот" ? "swing" : "shoot");
  play(find("#" + enemy), lost ? "shake" : "miss");
  turn = enemy;
  showTurn();
}

function showTurn() {
  for (const side of ["left", "right"] as const) {
    (find(`#${side}-attack`) as HTMLButtonElement).disabled = side !== turn;
  }
  say("Ходит " + robots[turn]?.name);
}

// что делать, когда нажали «Атака» под роботом
export function onAttack(side: Side, action: () => void) {
  const button = find(`#${side}-attack`);
  button.hidden = false;
  button.addEventListener("click", action);
  showTurn();
}

// конец боя
export function showWinner(name: string) {
  document.body.classList.add("over");
  find("#" + turn).classList.add("broken"); // ход уже перешёл к проигравшему
  say("Победа! " + name);
}

// реванш: вернуть роботам поля, какими они были до боя (private проверяет только TypeScript, в готовом JavaScript поле видно)
find("#again").addEventListener("click", () => {
  document.body.classList.remove("over");
  for (const side of ["left", "right"] as const) {
    const robot = robots[side];
    if (robot) Object.assign(robot, fresh[side]);
    find("#" + side).classList.remove("broken", "shoot", "swing", "shake", "miss");
    find(`#${side} .pop`).textContent = "";
    drawHealth(side);
  }
  turn = "left";
  showTurn();
});
