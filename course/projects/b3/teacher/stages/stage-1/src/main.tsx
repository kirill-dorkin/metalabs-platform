// ═══ ЭТАП 1 · ПРОВАЙДЕРЫ
// QueryClient — кэш всех запросов к серверу. BrowserRouter — адреса страниц.
// retry: false — ошибку видно сразу, без трёх повторов.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
// ═══ ЭТАП 1 · ПРОВАЙДЕРЫ

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

createRoot(document.getElementById("root")!).render(
  // ═══ ЭТАП 1 · ПРОВАЙДЕРЫ
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </QueryClientProvider>,
);
