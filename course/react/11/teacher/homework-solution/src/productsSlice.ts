// Срез товаров. Импорты готовы, остальное пишете вы
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { products } from "./products";

const productsSlice = createSlice({
  name: "products",
  initialState: products,
  reducers: {
    priceChanged(state, action: PayloadAction<{ id: number; price: number }>) {
      const product = state.find((p) => p.id === action.payload.id);
      if (product) product.price = action.payload.price;
    },
  },
});

export const { priceChanged } = productsSlice.actions;
export default productsSlice.reducer;
