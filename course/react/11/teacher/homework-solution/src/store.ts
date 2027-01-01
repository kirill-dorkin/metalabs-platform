// Стор магазина: три среза
import { configureStore } from "@reduxjs/toolkit";
import cartReducer from "./cartSlice";
import productsReducer from "./productsSlice";
import userReducer from "./userSlice";

export const store = configureStore({
  reducer: { user: userReducer, products: productsReducer, cart: cartReducer },
});
export type RootState = ReturnType<typeof store.getState>;
