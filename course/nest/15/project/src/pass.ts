// Карта гостя: имя, ключ от этажей и номер брони. По брони отель даёт новый ключ, если старый испортился
export type Pass = { name: string; key: string; booking: string };

// гость получил карту или новый ключ
export function savePass(pass: Pass) {
  // ▸ 1
  localStorage.setItem("pass", JSON.stringify(pass));
  // ◂
  window.dispatchEvent(new CustomEvent("pass", { detail: pass })); // карта на экране обновится
}

// session.tsx вызывает эту функцию, когда страница открывается
export function readPass(): Pass | null {
  // ▸ 2
  const saved = localStorage.getItem("pass");
  if (saved) return JSON.parse(saved);
  // ◂
  return null;
}
