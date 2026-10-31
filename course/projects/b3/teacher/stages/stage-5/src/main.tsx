// ═══ ЭТАП 1 · ПРОВАЙДЕРЫ
// QueryClient — кэш всех запросов к серверу. BrowserRouter — адреса страниц.
// retry: false — ошибку видно сразу, без трёх повторов.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
import { createRoot } from "react-dom/client";
import App from "./App";
// ═══ ЭТАП 5 · ВХОД
import { AuthProvider } from "./auth/AuthContext";
import "./styles.css";
// ═══ ЭТАП 1 · ПРОВАЙДЕРЫ

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

createRoot(document.getElementById("root")!).render(
  // ═══ ЭТАП 1 · ПРОВАЙДЕРЫ
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      {/* ═══ ЭТАП 5 · ВХОД: AuthProvider внутри QueryClientProvider — при выходе он чистит кэш ═══ */}
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </QueryClientProvider>,
);
