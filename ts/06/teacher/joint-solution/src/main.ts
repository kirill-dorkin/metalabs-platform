// TypeScript #6 · Вместе · Каталог на TypeScript — решение
import type { Product } from "./types";

function $<T extends Element>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error("Нет элемента " + selector);
  return el;
}

const catalog = $<HTMLDivElement>("#catalog");
const cartList = $<HTMLUListElement>("#cart");
const total = $<HTMLParagraphElement>("#total");
const search = $<HTMLFormElement>("#search");
const query = $<HTMLInputElement>("#query");
const clearBtn = $<HTMLButtonElement>("#clear");
console.log(catalog.id);

async function loadProducts(): Promise<Product[]> {
  const res = await fetch("/products.json");
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json() as Promise<Product[]>;
}

async function loadJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json() as Promise<T>;
}

let products: Product[] = [];
let cart: Product[] = [];

function render(list: Product[]): void {
  catalog.innerHTML = "";
  for (const p of list) {
    const card = document.createElement("article");
    card.className = "card";
    const h3 = document.createElement("h3");
    h3.textContent = p.title;
    const price = document.createElement("p");
    price.textContent = p.price + " сом";
    const btn = document.createElement("button");
    btn.textContent = "В корзину";
    btn.addEventListener("click", (e: MouseEvent) => {
      e.preventDefault();
      addToCart(p);
    });
    card.append(h3, price, btn);
    catalog.append(card);
  }
}

function renderCart(): void {
  cartList.innerHTML = "";
  for (const p of cart) {
    const li = document.createElement("li");
    li.textContent = p.title + " — " + p.price;
    const del = document.createElement("button");
    del.textContent = "✕";
    del.addEventListener("click", () => removeFromCart(p.id));
    li.append(del);
    cartList.append(li);
  }
  total.textContent = "Итого: " + cart.reduce((s, p) => s + p.price, 0) + " сом";
}

function addToCart(p: Product): void {
  cart = [...cart, p];
  renderCart();
  console.log("+ " + p.title + " → " + total.textContent);
}

function removeFromCart(id: number): void {
  const p = cart.find((x) => x.id === id);
  cart = cart.filter((x) => x.id !== id);
  renderCart();
  console.log("− " + (p?.title ?? "?") + " → " + total.textContent);
}

search.addEventListener("submit", (e: SubmitEvent) => {
  e.preventDefault();
  const q = query.value.trim().toLowerCase();
  const found = products.filter((p) => p.title.toLowerCase().includes(q));
  render(found);
  console.log("Найдено: " + found.length);
});

clearBtn.addEventListener("click", () => {
  cart = [];
  renderCart();
  console.log("Корзина пуста");
});

async function init(): Promise<void> {
  products = await loadProducts();
  console.log(products.length);
  render(products);
  console.log(document.querySelectorAll(".card").length);
  try {
    await loadJSON<string[]>("/categories.json");
  } catch (err) {
    console.log("Ошибка: " + (err as Error).message);
  }
}

init();
