type PriceTagProps = { price: number; oldPrice?: number };

export default function PriceTag({ price, oldPrice }: PriceTagProps) {
  return (
    <p className="price">
      {price} сом {oldPrice && <s>{oldPrice}</s>}
    </p>
  );
}
