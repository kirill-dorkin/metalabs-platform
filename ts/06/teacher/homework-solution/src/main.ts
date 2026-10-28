// TypeScript #6 · Домашнее задание · Каталог на TypeScript — решение
import type { CartLine, Product } from "./types";
import { isProduct, loadJSON, loadProducts } from "./api";
import { cartTotal, renderCart, renderCatalog } from "./render";

function $<T extends Element>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error("Нет элемента " + selector);
  return el;
}

const catalog = $<HTMLDivElement>("#catalog");
const cartList = $<HTMLUListElement>("#cart");
const totalEl = $<HTMLParagraphElement>("#total");
const filterEl = $<HTMLSelectElement>("#filter");
const addForm = $<HTMLFormElement>("#add");
const titleInput = $<HTMLInputElement>("#title");
const priceInput = $<HTMLInputElement>("#price");
const categoryEl = $<HTMLSelectElement>("#category");

console.log(isProduct({ id: 1, title: "A", price: 1, category: "игры", inStock: true }), isProduct({ title: "x" }));

let products: Product[] = [];
let cart: CartLine[] = [];
let filter = "all";

const visible = (): Product[] => products.filter((p) => filter === "all" || p.category === filter);
const draw = (): void => renderCatalog(catalog, visible(), addToCart);

function addToCart(p: Product): void {
  const exists = cart.some((l) => l.product.id === p.id);
  cart = exists ? cart.map((l) => (l.product.id === p.id ? { ...l, qty: l.qty + 1 } : l)) : [...cart, { product: p, qty: 1 }];
  renderCart(cartList, cart, totalEl);
  const line = cart.find((l) => l.product.id === p.id);
  console.log("+ " + p.title + " × " + (line?.qty ?? 0));
}

$<HTMLButtonElement>("#checkout").addEventListener("click", () => {
  const count = cart.reduce((s, l) => s + l.qty, 0);
  console.log("Заказ: " + count + " шт., " + cartTotal(cart) + " сом");
});

filterEl.addEventListener("change", () => {
  filter = filterEl.value;
  draw();
  console.log(filter + ": " + visible().length);
});

type ProductForm = Omit<Product, "id" | "inStock">;

addForm.addEventListener("submit", (e: SubmitEvent) => {
  e.preventDefault();
  const form: ProductForm = { title: titleInput.value.trim(), price: priceInput.valueAsNumber, category: categoryEl.value };
  if (!(form.price > 0)) {
    console.log("Ошибка: цена должна быть больше 0");
    return;
  }
  const id = Math.max(0, ...products.map((p) => p.id)) + 1;
  products = [...products, { id, inStock: true, ...form }];
  draw();
  console.log("Добавлен: " + form.title + " (" + form.price + ")");
});

$<HTMLButtonElement>("#clear").addEventListener("click", () => {
  cart = [];
  renderCart(cartList, cart, totalEl);
  console.log("Корзина пуста");
});

async function init(): Promise<void> {
  products = await loadProducts();
  console.log(products.length);
  try {
    await loadJSON<string[]>("/reviews.json");
  } catch (err) {
    console.log("Отзывы недоступны: " + (err as Error).message);
  }
  draw();
  console.log(document.querySelectorAll(".card").length, document.querySelectorAll(".card button:disabled").length);
}

init();

// ОТВЕТЫ
// 1) Элемента с таким селектором может не быть. Проверяем один раз (helper $ бросает ошибку) — дальше тип без null.
// 2) Тип — только обещание для редактора; во время работы сервер может прислать что угодно. type guard отсеивает битые данные.
// 3) Vite только стирает типы и не проверяет их. Ошибки показывает редактор и команда npm run check.
