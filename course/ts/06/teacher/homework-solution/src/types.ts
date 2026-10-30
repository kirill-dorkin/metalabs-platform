export interface Product {
  id: number;
  title: string;
  price: number;
  category: string;
  inStock: boolean;
}

export interface CartLine {
  product: Product;
  qty: number;
}
