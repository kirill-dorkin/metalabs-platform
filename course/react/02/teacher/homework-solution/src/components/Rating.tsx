// ── БОНУС · РЕЙТИНГ ──
type RatingProps = { value: number; max?: number };

export default function Rating({ value, max = 5 }: RatingProps) {
  return (
    <div>
      <span className="rating">★ {value} из {max}</span>
      {value >= 4.5 && <b>Выбор покупателей</b>}
    </div>
  );
}
