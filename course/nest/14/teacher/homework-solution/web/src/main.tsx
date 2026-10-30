// Каркас готов — этот файл не трогаем.
// QueryClientProvider — кэш запросов для useQuery и useMutation (React #15–16).
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// retry: 1 — при ошибке повторить один раз, а не три (быстрее увидеть «Сервер недоступен»)
// refetchOnWindowFocus: false — не перезапрашивать при каждом возврате на вкладку (лишние строки в консоли)
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <App />
  </QueryClientProvider>,
);
