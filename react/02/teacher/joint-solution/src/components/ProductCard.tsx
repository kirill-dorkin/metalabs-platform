import Badge from "./Badge";
import styles from "./ProductCard.module.css";

type ProductCardProps = {
  title: string;
  price: number;
  isHit?: boolean;
  onSelect: (title: string) => void;
};

export default function ProductCard({ title, price, isHit = false, onSelect }: ProductCardProps) {
  return (
    <article className={styles.card}>
      <h3>{title}</h3>
      {isHit && <Badge>Хит</Badge>}
      <p className={styles.price}>{price} сом</p>
      <button onClick={() => onSelect(title)}>Выбрать</button>
    </article>
  );
}
