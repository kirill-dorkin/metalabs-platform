export type Category = {
  id: number;
  name: string;
};

export interface Product {
  readonly id: number;
  title: string;
  price: number;
  category: Category;
  inStock?: boolean;
}

export interface CartItem {
  product: Product;
  qty: number;
}
