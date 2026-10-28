// React #2 · Вместе · Карточки меню — решение
import Header from "./components/Header";
import ProductCard from "./components/ProductCard";
import Section from "./components/Section";
import Footer from "./components/Footer";

export default function App() {
  const handleSelect = (title: string) => console.log("Выбран: " + title);

  return (
    <main>
      <Header title="Кофейня «Утро»" />
      <Section title="Кофе">
        <ProductCard title="Латте" price={250} onSelect={handleSelect} />
        <ProductCard title="Капучино" price={230} onSelect={handleSelect} />
        <ProductCard title="Раф" price={280} isHit onSelect={handleSelect} />
      </Section>
      <Footer />
    </main>
  );
}
