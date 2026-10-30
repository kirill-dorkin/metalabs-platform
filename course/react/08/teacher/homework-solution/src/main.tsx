// Каркас готов — этот файл не трогаем.
// BrowserRouter следит за адресом в браузере и даёт работать
// Routes, Link и useParams внутри App.
// future — включаем поведение React Router v7 заранее (без предупреждений в консоли).
// (StrictMode отключён, чтобы логи в консоли не повторялись дважды.)
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <App />
  </BrowserRouter>
);
