// React #2 · Самостоятельно · Команда проекта — решение
import Title from "./components/Title";
import Member from "./components/Member";
import Group from "./components/Group";

export default function App() {
  const handleContact = (name: string) => console.log("Написать: " + name);
  const names = ["Айдай", "Эмир", "Чынара"];

  return (
    <main>
      <Title text="Команда проекта" />
      <Group title="Наша команда">
        <Member name="Айдай" role="Frontend" isLead onContact={handleContact} />
        <Member name="Эмир" role="Backend" onContact={handleContact} />
        <Member name="Чынара" role="Дизайн" color="#ff7a85" onContact={handleContact} />
      </Group>
      <p className="count">Участников: {names.length}</p>
    </main>
  );
}
