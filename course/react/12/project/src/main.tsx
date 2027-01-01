import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import App from "./App";
import { store } from "./store";
import "./index.css";

const root = createRoot(document.getElementById("root")!);

// ▸ 1
root.render(
  <Provider store={store}>
    <App />
  </Provider>
);
// ◂
