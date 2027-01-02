import { plants } from "./plants";

export default function App() {
  return (
    <main>
      <h1>Зелёный дом</h1>
      <p>{plants[0].icon} {plants[0].name}</p>
    </main>
  );
}
