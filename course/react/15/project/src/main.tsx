// Готово. QueryClient хранит ответы сервера, QueryClientProvider даёт их всем компонентам.
// retry: false: об ошибке узнаём сразу, без трёх повторов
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
