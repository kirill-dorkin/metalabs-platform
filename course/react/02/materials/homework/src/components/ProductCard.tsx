// Карточка уже начата: она получает товар целиком и показывает название. Остальное добавите вы
import { Product } from "../products";

type ProductCardProps = {
  product: Product;
};

export default function ProductCard({ product }: ProductCardProps) {
  return (
    <article>
      <h3>{product.title}</h3>
    </article>
  );
}
