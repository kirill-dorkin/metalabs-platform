// Каркас готов, этот файл не трогаем.
// StrictMode при разработке включает каждый эффект дважды: забытая отписка сразу видна.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
