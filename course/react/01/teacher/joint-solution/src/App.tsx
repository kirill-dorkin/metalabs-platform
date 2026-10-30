// React #1 · Вместе · Витрина кофейни — решение
function Badge() {
  return <span className="badge">Хит</span>;
}

function Footer() {
  const year = 2026;
  if (year < 2000) return null;
  return <footer>© {year} Кофейня</footer>;
}

export default function App() {
  const name = "Латте";
  const price = 250;
  const isOpen = true;
  const hasDiscount = false;

  return (
    <main>
      <h1>Кофейня «Утро»</h1>
      <p className="price">{name} — {price} сом</p>
      <p className="double">Два латте — {price * 2} сом</p>
      <span className="fresh" style={{ color: "green", fontWeight: 700 }}>Свежая обжарка</span>
      {isOpen && <p className="open">Открыто</p>}
      {hasDiscount ? <b className="discount">Скидка 10%</b> : <span className="discount">Скидок нет</span>}
      <div>
        <Badge />
        <Badge />
      </div>
      <Footer />
    </main>
  );
}
