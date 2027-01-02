// ═══ Проверка: готовый файл, НЕ трогаем ═══
// npm run check:ws поднимает приложение на свободном порту, подключает четырёх игроков и печатает,
// кто что получил. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import type { AddressInfo } from "node:net";
import { NestFactory } from "@nestjs/core";
import { io, Socket } from "socket.io-client";
import { AppModule } from "./app.module";

const inbox = new Map<string, string[]>();
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const show = (data: any) => (Array.isArray(data) ? "[" + data.join(", ") + "]" : String(data));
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
  const come = (name: string, token: string) => new Promise<Socket>((done) => {
    const socket = io(url, { auth: { token }, forceNew: true });
    inbox.set(name, []);
    socket.onAny((event, data) => inbox.get(name)?.push(event + " " + show(data)));
    socket.on("connect", () => done(socket));
  });
  const send = (name: string, socket: Socket, event: string, data?: unknown) => socket.emit(event, data ?? "", (a: unknown) => inbox.get(name)?.push(reply(a)));

  const aibek = await come("Айбек", "p-1"), bermet = await come("Бермет", "p-2"), ruslan = await come("Руслан", "p-3"), samara = await come("Самара", "p-4");
  await act("Айбек: join, код 12", () => send("Айбек", aibek, "join", "12"));
  await act("Айбек: join, код 1234", () => send("Айбек", aibek, "join", "1234"));
  await act("Самара: join, код 9999", () => send("Самара", samara, "join", "9999"));
  await act("Бермет: join, код 1234", () => send("Бермет", bermet, "join", "1234"));
  await act("Руслан: join, код 1234", () => send("Руслан", ruslan, "join", "1234"));
  await act("Самара: join, код 1234", () => send("Самара", samara, "join", "1234"));
  await act("Бермет: leave", () => send("Бермет", bermet, "leave"));
  await act("Руслан закрывает игру", () => { ruslan.close(); inbox.delete("Руслан"); });
  await act("Айбек: join, код 9999", () => send("Айбек", aibek, "join", "9999"));
  process.exit(0);
}
main();
