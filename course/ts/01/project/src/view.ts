// Готовая часть: рисует чек, пиалы и кнопки. Расчёты вы пишете в main.ts.
const byId = (id: string) => document.getElementById(id)!;
const input = byId("bill") as HTMLInputElement;
const money = (sum: number) => sum.toLocaleString("ru-RU") + " сом";
const MAX_PEOPLE = 10;

// напечатать название и сумму счёта
export function showBill(cafe: string, bill: number) {
  byId("cafe").textContent = cafe;
  input.value = bill ? String(bill) : "";
  input.parentElement!.hidden = false;
}

// показать проценты чаевых; выбранный закрашен
export function showTips(tips: number[], percent: number) {
  byId("tips").replaceChildren(...tips.map((value) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = value + "%";
    button.value = String(value);
    button.disabled = true;
    button.setAttribute("aria-pressed", String(value === percent));
    return button;
  }));
}

// сумма чаевых в чеке
export function showTip(sum: number) {
  byId("tip").textContent = money(sum);
}

// итог, пиалы по числу гостей и доля каждого
export function showTotal(total: number, people: number, share: number) {
  byId("total").textContent = money(total);
  byId("share").textContent = money(share);
  byId("party").dataset.ready = "yes";
  const cups = byId("cups");
  cups.setAttribute("aria-label", "За столом: " + people);
  while (cups.children.length > people) cups.lastElementChild!.remove();
  while (cups.children.length < people) cups.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#cup" /></svg>');
  (byId("less") as HTMLButtonElement).disabled = people <= 1;
  (byId("more") as HTMLButtonElement).disabled = people >= MAX_PEOPLE;
}

// что делать, когда выбрали процент
export function onTip(action: (value: number) => void) {
  const buttons = [...byId("tips").querySelectorAll("button")];
  for (const button of buttons) {
    button.disabled = false;
    button.addEventListener("click", () => {
      for (const other of buttons) other.setAttribute("aria-pressed", String(other === button));
      action(Number(button.value));
    });
  }
}

// что делать, когда гостей стало больше (1) или меньше (-1)
export function onPeople(action: (add: number) => void) {
  byId("party").dataset.buttons = "yes";
  byId("less").addEventListener("click", () => action(-1));
  byId("more").addEventListener("click", () => action(1));
}

// что делать, когда в поле ввели сумму: сюда приходит текст из поля, только цифры
export function onBill(action: (text: string) => void) {
  input.readOnly = false;
  input.addEventListener("input", () => action(input.value.replace(/\D/g, "")));
}

// что делать, когда навели на QR-код: сюда приходит текст, который в нём записан
export function onScan(action: (text: string) => void) {
  byId("codes").dataset.ready = "yes";
  const scan = (text: string) => { say(""); action(text); };
  byId("codeBill").addEventListener("click", () => scan("1850"));
  byId("codeMenu").addEventListener("click", () => scan('"Плов, манты, чай"'));
}

// сообщение внизу
export function say(text: string) {
  byId("note").textContent = text;
}
