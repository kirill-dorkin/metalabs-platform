import { useState } from "react";
import { initialProducts, Product } from "./products";

export default function App() {
  const [products, setProducts] = useState(initialProducts);

  return (
    <main>
      <h1>Каталог</h1>
    </main>
  );
}
