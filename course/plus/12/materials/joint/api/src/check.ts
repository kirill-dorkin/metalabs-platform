// ═══ Проверка сервера: готовый файл, НЕ трогаем ═══
// npm run check:ws поднимает приложение на свободном порту, подключает два экрана и баристу
// и печатает, кто что получил. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import type { AddressInfo } from "node:net";
import { NestFactory } from "@nestjs/core";
import { io, Socket } from "socket.io-client";
import { AppModule } from "./app.module";

const inbox = new Map<string, string[]>();
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const order = (o: any) => "#" + o?.id + " " + o?.drink + (o?.ready ? " готов" : "");
const show = (data: any) => (Array.isArray(data) ? "[" + data.map(order).join(", ") + "]" : data && typeof data === "object" ? order(data) : String(data));

async function act(title: string, action: () => unknown) {
  for (const name of inbox.keys()) inbox.set(name, []);
  await action();
  await wait(300);
  console.log(title);
  for (const [name, got] of inbox) console.log("  " + name + " ← " + (got.join(", ") || "тишина"));
}

async function main() {
  const app = await NestFactory.create(AppModule, { logger: ["error"] });
  await app.listen(0);
  const url = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;
  const come = (name: string) => new Promise<Socket>((done, fail) => {
    const socket = io(url, { forceNew: true, reconnection: false });
    inbox.set(name, []);
    socket.onAny((event, data) => inbox.get(name)?.push(event + " " + show(data)));
    socket.on("connect", () => done(socket));
    socket.on("connect_error", () => fail(new Error("нет связи")));
  });

  try {
    const page = await fetch(url + "/socket.io/?EIO=4&transport=polling", { headers: { Origin: "http://localhost:5173" } });
    console.log("Страница с http://localhost:5173: " + (page.headers.get("access-control-allow-origin") === "http://localhost:5173" ? "можно" : "нельзя"));
    let hall!: Socket, barista!: Socket;
    await act("Подключился экран в зале", async () => { hall = await come("Зал"); });
    await act("Подключился бариста", async () => { barista = await come("Бариста"); });
    await act("Бариста: order:add, Раф", () => barista.emit("order:add", { drink: "Раф" }));
    await act("Бариста: order:add, Какао", () => barista.emit("order:add", { drink: "Какао" }));
    await act("Бариста: order:ready, 2", () => barista.emit("order:ready", 2));
    await act("Подключился второй экран", async () => { await come("Экран 2"); });
  } catch {
    console.log("Нет связи с сервером: у класса есть @WebSocketGateway? OrdersGateway стоит в providers?");
  }
  process.exit(0);
}
main();
