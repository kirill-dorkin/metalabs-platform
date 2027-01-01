// Срез корзины. Начало файла готово, остальное пишете вы
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "./store";
import { loggedOut } from "./userSlice";

// в корзине только номер товара и количество: название и цена лежат в товарах
type CartLine = { id: number; qty: number };
const initialState: CartLine[] = [];
