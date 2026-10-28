export interface Product {
  id: number;
  title: string;
  price: number;
  oldPrice?: number;
  rating: number;
  inStock: boolean;
}
