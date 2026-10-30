// Каркас готов — этот файл не трогаем.
// Он находит <div id="root"> и рисует в нём компонент App.
// (StrictMode отключён, чтобы логи в консоли не повторялись дважды.)
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);
