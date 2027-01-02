// ═══ Проверка: готовый файл, НЕ трогаем ═══
// npm run check:ws поднимает приложение на свободном порту, подключает двух клиентов и оператора
// и печатает, кто что получил. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import type { AddressInfo } from "node:net";
import { NestFactory } from "@nestjs/core";
import { io, Socket } from "socket.io-client";
import { AppModule } from "./app.module";

const inbox = new Map<string, string[]>();
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const line = (m: any) => (m?.text !== undefined ? m.from + " (разговор " + m.clientId + "): " + String(m.text).slice(0, 40) : m?.name ? m.name : String(m));
const show = (data: any) => (Array.isArray(data) ? "[" + data.map(line).join(", ") + "]" : line(data));
const reply = (a: any) => "ответ: " + (a?.ok ? "принято" : a?.error ?? JSON.stringify(a));

async function act(title: string, action: () => unknown) {
  for (const name of inbox.keys()) inbox.set(name, []);
  await action();
  await wait(250);
  console.log(title);
  for (const [name, got] of inbox) console.log("  " + name + " ← " + (got.join(" | ") || "тишина"));
}

async function main() {
  const app = await NestFactory.create(AppModule, { logger: ["error"] });
  await app.listen(0);
  const url = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;
  const come = async (name: string, token?: string) => {
    const socket = io(url, { auth: { token }, forceNew: true, reconnection: false });
    inbox.set(name, []);
    socket.onAny((event, data) => inbox.get(name)?.push(event + " " + show(data)));
    socket.on("disconnect", (why) => { if (why === "io server disconnect") inbox.get(name)?.push("сервер закрыл связь"); });
    await wait(150);
    return socket;
  };
  const send = (name: string, socket: Socket, event: string, data: unknown) => socket.emit(event, data, (a: unknown) => inbox.get(name)?.push(reply(a)));

  let aizada!: Socket, marat!: Socket, nurai!: Socket;
  await act("Чужой без токена", () => come("Чужой"));
  inbox.delete("Чужой");
  await act("На связи Айзада, Марат и оператор Нурай", async () => {
    aizada = await come("Айзада", "tok-aizada");
    marat = await come("Марат", "tok-marat");
    nurai = await come("Нурай", "tok-nurai");
  });
  await act("Айзада спрашивает", () => send("Айзада", aizada, "ask", { text: "Где мой заказ?" }));
  await act("Марат подделывает имя и номер", () => send("Марат", marat, "ask", { text: "Верните деньги", from: "Айзада", clientId: 1 }));
  await act("Айзада отправляет пробелы", () => send("Айзада", aizada, "ask", { text: "   " }));
  await act("Айзада отправляет 201 букву", () => send("Айзада", aizada, "ask", { text: "а".repeat(201) }));
  await act("Айзада отправляет число", () => send("Айзада", aizada, "ask", { text: 42 }));
  await act("Айзада отправляет пустое событие", () => send("Айзада", aizada, "ask", null));
  await act("Нурай отвечает Айзаде", () => send("Нурай", nurai, "answer", { clientId: 1, text: "Курьер уже едет" }));
  await act("Марат отвечает вместо оператора", () => send("Марат", marat, "answer", { clientId: 1, text: "Заказ отменён" }));
  await act("Айзада открывает чат снова", async () => {
    aizada.close();
    inbox.delete("Айзада");
    aizada = await come("Айзада", "tok-aizada");
  });
  await act("Нурай открывает чат снова", async () => {
    nurai.close();
    inbox.delete("Нурай");
    nurai = await come("Нурай", "tok-nurai");
  });
  process.exit(0);
}
main();
