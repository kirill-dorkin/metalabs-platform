// Сервер предсказаний: магический шар отвечает на запросы
import http from "node:http";
import { fortunes } from "./fortunes";
import { page } from "./page";

// ответ в JSON одним вызовом
function sendJson(res: http.ServerResponse, status: number, data: unknown) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

// собирает тело запроса из частей; вместо неверного JSON отдаёт пустой объект
async function readJson(req: http.IncomingMessage): Promise<{ text?: string }> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk);
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) ?? {};
  } catch {
    return {};
  }
}

export function createAppServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");

    // страница с шаром: http://localhost:3000
    if (req.method === "GET" && url.pathname === "/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(page);
    }

    // ▸ 1
    if (req.method === "GET" && url.pathname === "/hello") {
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Шар слушает. Ваше имя?");
    }
    // ◂

    // ▸ 2
    if (req.method === "GET" && url.pathname === "/fortune") {
      const name = url.searchParams.get("name") ?? "Гость";
      const text = fortunes[name.length % fortunes.length];
      return sendJson(res, 200, { name, text });
    }
    // ◂

    // ▸ 3
    if (req.method === "GET" && url.pathname === "/friends") {
      const a = url.searchParams.get("a") ?? "Вы";
      const b = url.searchParams.get("b") ?? "Шар";
      const percent = 50 + (a.length * b.length) % 51;
      return sendJson(res, 200, { a, b, percent });
    }
    // ◂

    // ▸ 4
    if (req.method === "POST" && url.pathname === "/book") {
      const { text } = await readJson(req);
      if (!text) return sendJson(res, 400, { error: "Нет текста" });
      fortunes.push(text);
      return sendJson(res, 201, { added: text });
    }
    // ◂

    // ▸ 5
    if (req.method === "GET" && url.pathname === "/book") {
      return sendJson(res, 200, fortunes);
    }
    // ◂

    // ни один маршрут не подошёл
    sendJson(res, 404, { error: "Шар молчит: такого адреса нет" });
  });
}
