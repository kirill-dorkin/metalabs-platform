// ═══ ЭТАП 1 · ПРОВАЙДЕРЫ
// QueryClient — кэш всех запросов к серверу. BrowserRouter — адреса страниц.
// retry: false — ошибку видно сразу, без трёх повторов.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
// ═══ /1
import { createRoot } from "react-dom/client";
import App from "./App";
// ═══ ЭТАП 5 · ВХОД
import { AuthProvider } from "./auth/AuthContext";
// ═══ /5
import "./styles.css";
// ═══ ЭТАП 1 · ПРОВАЙДЕРЫ

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
// ═══ /1

createRoot(document.getElementById("root")!).render(
  // ═══ ДО 1
  <App />,
  // ═══ /ДО 1
  // ═══ ЭТАП 1 · ПРОВАЙДЕРЫ
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      {/* ═══ ДО 5 ═══ */}
      <App />
      {/* ═══ /ДО 5 ═══ */}
      {/* ═══ ЭТАП 5 · ВХОД: AuthProvider внутри QueryClientProvider — при выходе он чистит кэш ═══ */}
      <AuthProvider>
        <App />
      </AuthProvider>
      {/* ═══ /5 ═══ */}
    </BrowserRouter>
  </QueryClientProvider>,
  // ═══ /1
);
