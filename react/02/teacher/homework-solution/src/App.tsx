// React #2 · Домашнее задание · Карточки товаров — решение
import type { Product } from "./types";
import Header from "./components/Header";
import ProductCard from "./components/ProductCard";
import Section from "./components/Section";
import Footer from "./components/Footer";

const products: Product[] = [
  { id: 1, title: "Наушники", price: 2500, oldPrice: 3000, rating: 4.7, inStock: true },
  { id: 2, title: "Чайник", price: 1800, rating: 4.2, inStock: false },
  { id: 3, title: "Колонка", price: 3200, oldPrice: 4000, rating: 4.9, inStock: true },
];

export default function App() {
  const handleAdd = (p: Product) => console.log("В корзину: " + p.title + " (" + p.price + ")");

  return (
    <main>
      <Header title="Магазин" />
      <Section title="Электроника">
        <ProductCard product={products[0]} onAdd={handleAdd} />
        <ProductCard product={products[1]} onAdd={handleAdd} />
        <ProductCard product={products[2]} onAdd={handleAdd} />
      </Section>
      <Footer />
    </main>
  );
}

// ОТВЕТЫ
// 1) Компонент — функция, props — её параметры: с типами, обязательные и с значениями по умолчанию.
// 2) children позволяет передать любую разметку (несколько элементов, другие компоненты), а не только строку.
// 3) Родитель передаёт функцию в props (onAdd), ребёнок вызывает её при событии.
