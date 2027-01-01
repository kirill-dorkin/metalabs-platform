// Уведомление внизу экрана и летящие сердца. Вызов: notify("текст")
let timer = 0;

export function notify(text: string): void {
  document.querySelector(".note")?.remove();
  const note = document.createElement("div");
  note.className = "note";
  note.setAttribute("role", "status");
  note.textContent = text;

  for (let i = 0; i < 9; i++) {
    const heart = document.createElement("i");
    heart.style.left = 6 + i * 11 + "%";
    heart.style.animationDelay = ((i * 5) % 9) * 60 + "ms";
    heart.style.fontSize = 22 + ((i * 7) % 5) * 7 + "px";
    note.append(heart);
  }

  document.body.append(note);
  clearTimeout(timer);
  timer = window.setTimeout(() => note.remove(), 2400);
}
