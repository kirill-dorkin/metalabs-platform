// Адреса приложения. ШАГ 2: <Routes> — /login для всех, / — только после входа (RequireAuth)
import NotesPage from "./pages/NotesPage";

export default function App() {
  return <NotesPage />; // сейчас без входа — сервер ответит 401 «Нужен токен»
}
