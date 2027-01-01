// Готовая часть: рисует кота и кнопки. Логику кота вы пишете в main.ts.
type Color = "ginger" | "gray" | "black";
type Mood = "sleep" | "eat" | "happy" | "angry" | "play";

const byId = (id: string) => document.getElementById(id)!;

// открыть коробку: внутри кот выбранного цвета
export function openBox(color: Color) {
  document.body.dataset.color = color;
}

// показать настроение: лицо кота и цвет комнаты (стили в style.css)
export function show(mood: Mood) {
  document.body.dataset.mood = mood;
}

// написать слова кота в облачке
export function say(text: string) {
  byId("bubble").textContent = text;
}

// добавить кнопку под котом
export function addButton(title: string, action: () => void) {
  const button = document.createElement("button");
  button.textContent = title;
  button.addEventListener("click", action);
  byId("buttons").append(button);
}

// что делать, когда кота погладили (нажали на него)
export function onCat(action: () => void) {
  byId("cat").addEventListener("click", action);
}
