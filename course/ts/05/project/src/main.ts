import "./style.css";
import "./view"; // рисует пустую арену
import { showWeapon, showRobot, showHealth, onAttack, showWinner } from "./view";

// ▸ 1
interface Weapon {
  name: string;
  hit(): number;
}
class Laser implements Weapon {
  name = "Лазер";
  hit(): number { return 18; }
}
showWeapon(new Laser());
// ◂

// ▸ 2
class Hammer implements Weapon {
  name = "Молот";
  hit(): number { return Math.random() < 0.5 ? 40 : 0; }
}
showWeapon(new Hammer());
// ◂

// ▸ 3
class Robot {
  private hp = 100;
  constructor(public name: string, public weapon: Weapon) {}
  get health(): number { return Math.max(0, this.hp); }
  hurt(n: number): void { this.hp -= n; }
  attack(enemy: Robot): void { enemy.hurt(this.weapon.hit()); }
}
const red = new Robot("Искра", new Laser());
showRobot("left", red);
// ◂

// ▸ 4
const blue = new Robot("Гром", new Hammer());
showRobot("right", blue);
// ◂

// ▸ 5
function fight(a: Robot, b: Robot): void {
  a.attack(b);
  showHealth();
  if (b.health === 0) showWinner(a.name);
}
onAttack("left", () => fight(red, blue));
onAttack("right", () => fight(blue, red));
// ◂
