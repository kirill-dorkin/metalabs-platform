// Корзина: контекст, провайдер и хук
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Product } from "./products";

type CartItem = { product: Product; qty: number };
type CartValue = {
  items: CartItem[];
  count: number;
  total: number;
  add: (p: Product) => void;
  changeQty: (id: number, delta: number) => void;
  remove: (id: number) => void;
  clear: () => void;
};

const CartContext = createContext<CartValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => JSON.parse(localStorage.getItem("cart") ?? "[]"));

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(items));
  }, [items]);

  // вычисляем — не храним
  const count = items.reduce((s, i) => s + i.qty, 0);
  const total = items.reduce((s, i) => s + i.qty * i.product.price, 0);

  function add(p: Product) {
    const exists = items.some((i) => i.product.id === p.id);
    setItems(exists ? items.map((i) => (i.product.id === p.id ? { ...i, qty: i.qty + 1 } : i)) : [...items, { product: p, qty: 1 }]);
    console.log("Добавлен: " + p.title);
  }

  function remove(id: number) {
    const item = items.find((i) => i.product.id === id);
    setItems(items.filter((i) => i.product.id !== id));
    console.log("Удалён: " + item?.product.title);
  }

  function changeQty(id: number, delta: number) {
    const item = items.find((i) => i.product.id === id);
    if (!item) return;
    if (item.qty + delta <= 0) return remove(id);
    setItems(items.map((i) => (i.product.id === id ? { ...i, qty: i.qty + delta } : i)));
  }

  const clear = () => setItems([]);

  return <CartContext.Provider value={{ items, count, total, add, changeQty, remove, clear }}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart — только внутри CartProvider");
  return value;
}
