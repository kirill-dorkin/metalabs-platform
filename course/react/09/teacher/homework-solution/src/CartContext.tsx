// Корзина: контекст, провайдер и хук
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Product } from "./products";

// строка корзины: товар и сколько его штук
type CartItem = { product: Product; qty: number };
type CartValue = {
  items: CartItem[];
  count: number;
  total: number;
  add: (product: Product) => void;
  remove: (product: Product) => void;
  changeQty: (product: Product, delta: number) => void; // бонус
  clear: () => void; // бонус
};

const CartContext = createContext<CartValue | null>(null);

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart нужен внутри CartProvider");
  return value;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => JSON.parse(localStorage.getItem("cart") ?? "[]"));

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(items));
  }, [items]);

  // вычисляем, не храним
  const count = items.reduce((sum, i) => sum + i.qty, 0);
  const total = items.reduce((sum, i) => sum + i.qty * i.product.price, 0);

  function add(product: Product) {
    const inCart = items.some((i) => i.product.id === product.id);
    if (inCart) setItems(items.map((i) => (i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i)));
    else setItems([...items, { product, qty: 1 }]);
    console.log("Добавлен: " + product.title);
  }

  function remove(product: Product) {
    setItems(items.filter((i) => i.product.id !== product.id));
    console.log("Удалён: " + product.title);
  }

  // ── БОНУС · КОЛИЧЕСТВО И ЗАКАЗ ──
  function changeQty(product: Product, delta: number) {
    const next = items.map((i) => (i.product.id === product.id ? { ...i, qty: i.qty + delta } : i));
    if (next.some((i) => i.qty === 0)) remove(product);
    else setItems(next);
  }

  const clear = () => setItems([]);

  return (
    <CartContext.Provider value={{ items, count, total, add, remove, changeQty, clear }}>
      {children}
    </CartContext.Provider>
  );
}
