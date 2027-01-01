// Срез корзины. Начало файла готово, остальное пишете вы
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type Drink = { id: number; title: string; price: number };
// & соединяет два типа: все поля Drink и ещё qty (сколько штук)
type CartItem = Drink & { qty: number };
