// Node.js #2 · Домашнее задание · Эхо-сервер: решение
import http from "node:http";

function sendText(res: http.ServerResponse, status: number, text: string) {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8", "X-Server": "echo" });
  res.end(text);
}

function sendJson(res: http.ServerResponse, status: number, data: unknown) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "X-Server": "echo" });
  res.end(JSON.stringify(data));
}

async function readBody(req: http.IncomingMessage) {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

const history: string[] = [];

export function createAppServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const text = url.searchParams.get("text") ?? "";
    history.push(url.pathname);

    if (req.method === "GET" && url.pathname === "/echo") {
      if (text === "") return sendText(res, 400, "Нужен параметр text");
      return sendText(res, 200, text);
    }

    if (req.method === "GET" && url.pathname === "/reverse") {
      if (text === "") return sendText(res, 400, "Нужен параметр text");
      return sendText(res, 200, [...text].reverse().join(""));
    }

    if (req.method === "GET" && url.pathname === "/repeat") {
      if (text === "") return sendText(res, 400, "Нужен параметр text");
      const times = Number(url.searchParams.get("times"));
      if (times >= 1 && times <= 10) return sendText(res, 200, text.repeat(times));
      return sendText(res, 400, "times от 1 до 10");
    }

    if (req.method === "POST" && url.pathname === "/echo") {
      const raw = await readBody(req);
      try {
        return sendJson(res, 200, { youSent: JSON.parse(raw), length: raw.length });
      } catch {
        return sendJson(res, 400, { error: "Неверный JSON" });
      }
    }

    // сюда /echo доходит только с чужим методом
    if (url.pathname === "/echo") return sendJson(res, 405, { error: "Метод не поддерживается" });

    if (req.method === "GET" && url.pathname === "/stats") {
      const echo = history.filter((path) => path === "/echo").length;
      return sendJson(res, 200, { total: history.length, echo });
    }

    if (req.method === "GET" && url.pathname === "/letters") return sendLetters(res, text); // БОНУС

    sendText(res, 404, "Не найдено");
  });
}

// ── БОНУС ──
function sendLetters(res: http.ServerResponse, text: string) {
  if (text === "") return sendText(res, 400, "Нужен параметр text");
  const letters: Record<string, number> = {};
  for (const letter of text.toLowerCase()) letters[letter] = (letters[letter] ?? 0) + 1;
  sendJson(res, 200, letters);
}
