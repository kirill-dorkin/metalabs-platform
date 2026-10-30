export type ProductId = number;

export interface Category {
  id: number;
  name: string;
}

export interface Product {
  readonly id: ProductId;
  title: string;
  price: number;
  category: Category;
  tags: string[];
  discount?: number;
}

export interface User {
  readonly id: number;
  name: string;
  email: string;
  phone?: string;
}

export interface Admin extends User {
  role: string;
}

export interface CartItem {
  product: Product;
  qty: number;
}

export interface Order {
  id: number;
  user: User;
  items: CartItem[];
  status: string;
}
