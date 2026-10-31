// ═══ ЭТАП 5 · Корзина: данные и localStorage (без DOM — только состояние) ═══
import { PRODUCTS } from "./products.js";

const KEY = "zerno-cart";

// { "2": 1, "10": 3 } — id товара → количество
let state = load();

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return saved && typeof saved === "object" ? saved : {};
  } catch {
    return {}; // в хранилище мусор — начинаем с пустой корзины
  }
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function add(id) {
  state[id] = (state[id] || 0) + 1;
  save();
}

// delta: +1 или -1. Дошли до нуля — товар убираем
export function change(id, delta) {
  const qty = (state[id] || 0) + delta;
  if (qty <= 0) delete state[id];
  else state[id] = Math.min(qty, 20);
  save();
}

export function remove(id) {
  delete state[id];
  save();
}

export function clear() {
  state = {};
  save();
}

// строки корзины: товар + количество + сумма строки
export function items() {
  return Object.entries(state)
    .map(([id, qty]) => {
      const product = PRODUCTS.find((p) => p.id === Number(id));
      return product ? { product, qty, sum: product.price * qty } : null;
    })
    .filter(Boolean);
}

export function count() {
  return items().reduce((total, item) => total + item.qty, 0);
}

export function total() {
  return items().reduce((total, item) => total + item.sum, 0);
}
