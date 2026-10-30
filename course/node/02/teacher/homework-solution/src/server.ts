// Node.js #2 · Домашнее задание · Эхо-сервер — решение
import http from "node:http";

type Ctx = { method: string; path: string };

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function send(res: http.ServerResponse, ctx: Ctx, status: number, type: string | null, body: string) {
  console.log("[сервер] " + ctx.method + " " + ctx.path + " " + status);
  res.writeHead(status, type ? { ...CORS, "Content-Type": type } : CORS);
  res.end(body);
}

const sendText = (res: http.ServerResponse, ctx: Ctx, status: number, text: string) => send(res, ctx, status, "text/plain; charset=utf-8", text);
const sendJson = (res: http.ServerResponse, ctx: Ctx, status: number, data: unknown) =>
  send(res, ctx, status, "application/json; charset=utf-8", JSON.stringify(data));

async function readBody(req: http.IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

let requests = 0;

export function createAppServer() {
  return http.createServer(async (req, res) => {
    requests += 1;
    const url = new URL(req.url ?? "/", "http://localhost");
    const ctx: Ctx = { method: req.method ?? "GET", path: url.pathname };
    const text = url.searchParams.get("text");

    if (ctx.method === "OPTIONS") return send(res, ctx, 204, null, "");

    if (ctx.method === "GET" && ["/echo", "/upper", "/reverse", "/repeat"].includes(ctx.path)) {
      if (!text) return sendText(res, ctx, 400, "Нужен параметр text");
      if (ctx.path === "/echo") return sendText(res, ctx, 200, text);
      if (ctx.path === "/upper") return sendText(res, ctx, 200, text.toUpperCase());
      if (ctx.path === "/reverse") return sendText(res, ctx, 200, [...text].reverse().join(""));
      const times = Number(url.searchParams.get("times"));
      if (!(times >= 1 && times <= 10)) return sendText(res, ctx, 400, "times от 1 до 10");
      return sendText(res, ctx, 200, text.repeat(times));
    }

    if (ctx.method === "POST" && ctx.path === "/echo") {
      const raw = await readBody(req);
      try {
        return sendJson(res, ctx, 200, { youSent: JSON.parse(raw), length: raw.length });
      } catch {
        return sendJson(res, ctx, 400, { error: "Неверный JSON" });
      }
    }

    if (ctx.method === "GET" && ctx.path === "/stats") return sendJson(res, ctx, 200, { requests });

    sendJson(res, ctx, 404, { error: "Не найдено" });
  });
}
