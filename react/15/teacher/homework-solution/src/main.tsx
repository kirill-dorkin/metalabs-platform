// Каркас готов — этот файл не трогаем.
// QueryClient — кэш всех запросов. QueryClientProvider даёт его компонентам
// (как Provider у Redux). retry: false — ошибку видно сразу, без трёх повторов.
// (StrictMode отключён, чтобы логи в консоли не повторялись дважды.)
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <App />
  </QueryClientProvider>
);
