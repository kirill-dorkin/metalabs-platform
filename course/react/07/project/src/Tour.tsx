const concerts = [
  { day: "12", month: "июня", city: "Бишкек", place: "Летняя сцена, 19:00" },
  { day: "28", month: "июня", city: "Каракол", place: "Берег Иссык-Куля, 20:00" },
  { day: "5", month: "июля", city: "Ош", place: "У подножия Сулайман-Тоо, 19:30" },
];

export default function Tour() {
  return (
    <section className="tour">
      <h1>Концерты</h1>
      {concerts.map((c) => (
        <article className="ticket" key={c.city}>
          <p className="date"><b>{c.day}</b>{c.month}</p>
          <div>
            <h2>{c.city}</h2>
            <p>{c.place}</p>
          </div>
        </article>
      ))}
    </section>
  );
}
