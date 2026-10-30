// Node.js #2 · Вместе · Сервер кофейни — решение
import http from "node:http";

type Drink = { id: number; title: string; price: number };
const menu: Drink[] = [
  { id: 1, title: "Латте", price: 250 },
  { id: 2, title: "Раф", price: 280 },
  { id: 3, title: "Капучино", price: 230 },
];

type Order = { id: number; drink: string; qty: number };
const orders: Order[] = [];

function sendJson(res: http.ServerResponse, status: number, data: unknown) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

async function readBody(req: http.IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

export function createAppServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const path = url.pathname;
    const method = req.method;

    if (path === "/" && method === "GET") {
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Привет из Node!");
      return;
    }

    if (path === "/menu") {
      if (method !== "GET") return sendJson(res, 405, { error: "Метод не поддерживается" });
      const max = url.searchParams.get("max");
      const list = max ? menu.filter((d) => d.price <= Number(max)) : menu;
      return sendJson(res, 200, list);
    }

    const match = path.match(/^\/menu\/(\d+)$/);
    if (match && method === "GET") {
      const id = Number(match[1]);
      const drink = menu.find((d) => d.id === id);
      return drink ? sendJson(res, 200, drink) : sendJson(res, 404, { error: "Нет напитка " + id });
    }

    if (path === "/orders" && method === "POST") {
      let body: { drinkId?: number; qty?: number };
      try {
        body = JSON.parse(await readBody(req));
      } catch {
        return sendJson(res, 400, { error: "Неверный JSON" });
      }
      const drink = menu.find((d) => d.id === body.drinkId);
      if (!drink || !body.qty || body.qty <= 0) return sendJson(res, 400, { error: "Нужны drinkId и qty" });
      const order = { id: orders.length + 1, drink: drink.title, qty: body.qty };
      orders.push(order);
      return sendJson(res, 201, order);
    }

    sendJson(res, 404, { error: "Не найдено" });
  });
}
