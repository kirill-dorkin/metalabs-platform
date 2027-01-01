import "./style.css";
import { showBill, showTips, showTip, showTotal, onTip, onPeople, onBill, onScan, say } from "./view";

// ▸ 1
const cafe: string = "Кафе Ош";
let bill: number = 1200;
showBill(cafe, bill);
// ◂

// ▸ 2
const tips: number[] = [5, 10, 15];
let percent = 10;
showTips(tips, percent);
// ◂

// ▸ 3
function getTip(sum: number, part: number): number {
  return Math.round(sum * part / 100);
}
showTip(getTip(bill, percent));
// ◂

// ▸ 4
let people = 3;
function update() {
  const tip = getTip(bill, percent);
  const total = bill + tip;
  showBill(cafe, bill);
  showTip(tip);
  showTotal(total, people, Math.ceil(total / people));
}
update();
// ◂

// ▸ 5
onTip((part: number) => {
  percent = part;
  update();
});
onPeople((add: number) => {
  people += add;
  update();
});
// ◂

// ▸ 6
onBill((text: string) => {
  bill = Number(text);
  update();
});
// ◂

// ▸ 7
onScan((text: string) => {
  const data: unknown = JSON.parse(text);
  if (typeof data === "number") {
    bill = data;
    update();
  } else {
    say("Это не счёт");
  }
});
// ◂
