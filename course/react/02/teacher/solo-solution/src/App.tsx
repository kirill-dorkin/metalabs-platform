// React #2 · Самостоятельно · Команда проекта: решение
import Group from "./components/Group";
import Member from "./components/Member";

export default function App() {
  const handleContact = (name: string) => console.log("Написать: " + name);
  const names = ["Айдай", "Эмир", "Чынара"];

  return (
    <main>
      <h1>Команда проекта</h1>
      <Group title="Наша команда">
        <Member name="Айдай" role="Frontend" label="Лидер" size={80} onContact={handleContact}>
          Собирает страницы
        </Member>
        <Member name="Эмир" role="Backend" onContact={handleContact}>
          Пишет сервер
        </Member>
        <Member name="Чынара" role="Дизайн" label="В отпуске">
          Рисует макеты
        </Member>
      </Group>
      <p className="count">Участников: {names.length}</p>
    </main>
  );
}
