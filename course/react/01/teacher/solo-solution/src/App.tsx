// React #1 · Самостоятельно · Карточка профиля — решение
function Footer() {
  return <footer>Обновлено: 2026</footer>;
}

export default function App() {
  const user = { name: "Айдай", age: 15, city: "Бишкек" };
  const isOnline = false;
  const skills = ["HTML", "CSS", "JS"];

  return (
    <main>
      <h1>Профиль</h1>
      <p className="name">{user.name}, {user.age}</p>
      <p className="city">Город: {user.city}</p>
      {user.age >= 14 && <span className="teen">Можно в кружок робототехники</span>}
      <span className="status">{isOnline ? "в сети" : "не в сети"}</span>
      <div className="avatar" style={{ width: 80, height: 80, background: "#61dafb", borderRadius: "50%" }} />
      <p className="skills">{skills.join(" · ")}</p>
      <Footer />
    </main>
  );
}
