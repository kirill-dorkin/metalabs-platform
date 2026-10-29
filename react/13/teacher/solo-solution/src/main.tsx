// Каркас готов — этот файл не трогаем.
// <Provider store={store}> — делает стор доступным всем компонентам внутри
// (как провайдер контекста в React #9).
// (StrictMode отключён, чтобы логи в консоли не повторялись дважды.)
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import App from "./App";
import { store } from "./store";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <Provider store={store}>
    <App />
  </Provider>
);
