import type { CartLine, Product } from "./types";

export function renderCatalog(root: HTMLElement, list: Product[], onAdd: (p: Product) => void): void {
  root.innerHTML = "";
  for (const p of list) {
    const card = document.createElement("article");
    card.className = "card";
    const h3 = document.createElement("h3");
    h3.textContent = p.title;
    const price = document.createElement("p");
    price.textContent = p.price + " сом";
    const btn = document.createElement("button");
    btn.textContent = "В корзину";
    btn.disabled = !p.inStock;
    btn.addEventListener("click", () => onAdd(p));
    card.append(h3, price, btn);
    root.append(card);
  }
}

export function cartTotal(lines: CartLine[]): number {
  return lines.reduce((s, l) => s + l.product.price * l.qty, 0);
}

export function renderCart(root: HTMLElement, lines: CartLine[], totalEl: HTMLElement): void {
  root.innerHTML = "";
  for (const l of lines) {
    const li = document.createElement("li");
    li.textContent = l.product.title + " × " + l.qty;
    root.append(li);
  }
  totalEl.textContent = "Итого: " + cartTotal(lines) + " сом";
}
