// Подвал уже начат: он показывает число, которое передал App. Единицу (unit) добавите вы в шаге 7
type SummaryProps = {
  count: number;
};

export default function Summary({ count }: SummaryProps) {
  return (
    <footer>
      В наличии: {count}
    </footer>
  );
}
