// Товары готовы, этот файл только читаем. ? у oldPrice: старая цена есть не у каждого товара
export interface Product {
  id: number;
  title: string;
  price: number;
  oldPrice?: number;
  rating: number;
  inStock: boolean;
}

export const products: Product[] = [
  { id: 1, title: "Наушники", price: 2500, oldPrice: 3000, rating: 4.7, inStock: true },
  { id: 2, title: "Чайник", price: 1800, rating: 4.2, inStock: false },
  { id: 3, title: "Колонка", price: 3200, oldPrice: 4000, rating: 4.9, inStock: true },
];
