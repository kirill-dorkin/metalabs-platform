// Корзина магазина. Первые строки готовы, остальное пишете вы: начните с шага 1 из App.tsx
import { createContext, useContext, useState, type ReactNode } from "react";
import type { Product } from "./products";

// строка корзины: товар и сколько его штук
type CartItem = { product: Product; qty: number };
