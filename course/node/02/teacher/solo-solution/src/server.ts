// Node.js #2 · Самостоятельно · Сервер заметок — решение
import http from "node:http";

type Note = { id: number; text: string; done: boolean };
let notes: Note[] = [{ id: 1, text: "Позвонить маме", done: false }];

function sendJson(res: http.ServerResponse, status: number, data: unknown, headers: Record<string, string | number> = {}) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...headers });
  res.end(JSON.stringify(data));
}

async function readBody(req: http.IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

async function readJson(req: http.IncomingMessage): Promise<Record<string, unknown> | null> {
  try {
    return JSON.parse(await readBody(req));
  } catch {
    return null;
  }
}

export function createAppServer() {
  return http.createServer(async (req, res) => {
    const path = new URL(req.url ?? "/", "http://localhost").pathname;
    const method = req.method;

    if (path === "/notes" && method === "GET") {
      return sendJson(res, 200, notes, { "X-Total-Count": notes.length });
    }

    if (path === "/notes" && method === "POST") {
      const body = await readJson(req);
      const text = typeof body?.text === "string" ? body.text.trim() : "";
      if (text.length < 3) return sendJson(res, 400, { error: "Нужен text от 3 знаков" });
      const note = { id: Math.max(0, ...notes.map((n) => n.id)) + 1, text, done: false };
      notes.push(note);
      return sendJson(res, 201, note);
    }

    if (path.startsWith("/notes/")) {
      const id = Number(path.split("/")[2]);
      const note = notes.find((n) => n.id === id);
      if (!note) return sendJson(res, 404, { error: "Нет заметки " + id });

      if (method === "GET") return sendJson(res, 200, note);
      if (method === "PATCH") {
        const body = await readJson(req);
        if (!body) return sendJson(res, 400, { error: "Неверный JSON" });
        const updated = { ...note, ...body, id };
        notes = notes.map((n) => (n.id === id ? (updated as Note) : n));
        return sendJson(res, 200, updated);
      }
      if (method === "DELETE") {
        notes = notes.filter((n) => n.id !== id);
        res.writeHead(204);
        return res.end();
      }
    }

    sendJson(res, 404, { error: "Не найдено" });
  });
}
