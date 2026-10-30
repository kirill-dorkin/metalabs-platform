// Каркас готов — этот файл не трогаем.
// QueryClientProvider — кэш запросов, BrowserRouter — адреса страниц (React #7).
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 4xx (401, 403, 404) повторять бессмысленно — ответ не изменится; сеть и 5xx — один повтор
      retry: (count, error) => {
        const status = (error as { status?: number }).status ?? 0;
        return count < 1 && !(status >= 400 && status < 500);
      },
      refetchOnWindowFocus: false,
    },
  },
});

createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    {/* future — включаем поведение React Router 7 заранее (без предупреждений в консоли) */}
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <App />
    </BrowserRouter>
  </QueryClientProvider>,
);
