// ═══ Проверка сервера: готовый файл, НЕ трогаем ═══
// npm run check:ws поднимает приложение на свободном порту, подключает участников клуба и печатает,
// кто что получил. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import type { AddressInfo } from "node:net";
import { NestFactory } from "@nestjs/core";
import { io, Socket } from "socket.io-client";
import { AppModule } from "./app.module";

const inbox = new Map<string, string[]>();
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const line = (m: any) => (m?.from ? "#" + m.id + " " + m.from + ": " + String(m.text).slice(0, 30) : String(m));
const show = (data: any) => (Array.isArray(data) ? "[" + data.map(line).join(", ") + "]" : line(data));
const reply = (a: any) => "ответ: " + (a?.ok ? "принято" + (a.history ? ", история " + show(a.history) : "") : a?.error ?? JSON.stringify(a));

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
  const send = async (name: string, socket: Socket, event: string, data: unknown) => {
    socket.emit(event, data, (a: unknown) => inbox.get(name)?.push(reply(a)));
    await wait(80);
  };

  await act("Подключается чужой", () => come("Чужой", "club-nobody"));
  inbox.delete("Чужой");
  let alina!: Socket, daniyar!: Socket, sezim!: Socket;
  await act("На связи Алина, Данияр и Сезим", async () => {
    alina = await come("Алина", "club-alina");
    daniyar = await come("Данияр", "club-daniyar");
    sezim = await come("Сезим", "club-sezim");
  });
  await act("Алина: комната «кулинария»", () => send("Алина", alina, "room:join", "кулинария"));
  await act("Алина: сообщение без комнаты", () => send("Алина", alina, "message:send", "Есть кто?"));
  await act("Алина и Данияр: музыка, Сезим: кино", async () => {
    await send("Алина", alina, "room:join", "музыка");
    await send("Данияр", daniyar, "room:join", "музыка");
    await send("Сезим", sezim, "room:join", "кино");
  });
  await act("Алина пишет: Кто играет на комузе?", () => send("Алина", alina, "message:send", " Кто играет на комузе? "));
  await act("Данияр отправляет пробелы", () => send("Данияр", daniyar, "message:send", "   "));
  await act("Данияр отправляет объект вместо строки", () => send("Данияр", daniyar, "message:send", { from: "Алина", text: "Я" }));
  await act("Данияр отправляет 301 букву", () => send("Данияр", daniyar, "message:send", "а".repeat(301)));
  await act("Алина переходит в кино", () => send("Алина", alina, "room:join", "кино"));
  await act("Данияр пишет: Я играю", () => send("Данияр", daniyar, "message:send", "Я играю"));
  let second!: Socket;
  await act("Сезим открывает вторую вкладку, тоже кино", async () => {
    second = await come("Сезим, вкладка 2", "club-sezim");
    await send("Сезим, вкладка 2", second, "room:join", "кино");
  });
  await act("Сезим закрывает вторую вкладку", () => { second.close(); inbox.delete("Сезим, вкладка 2"); });
  await act("Алина пишет в кино 21 сообщение и возвращается в музыку", async () => {
    sezim.close();
    inbox.delete("Сезим");
    for (let i = 1; i <= 21; i++) alina.emit("message:send", "Фильм " + i);
    await wait(300);
    inbox.set("Алина", []);
    await send("Алина", alina, "room:join", "музыка");
  });
  const films: any = await alina.timeout(500).emitWithAck("room:join", "кино").catch(() => null);
  console.log("В истории кино сообщений: " + (films?.history?.length ?? "нет ответа") + ", первое: " + (films?.history?.[0]?.text ?? "нет"));
  await alina.timeout(500).emitWithAck("room:join", "музыка").catch(() => null);
  await act("БОНУС. Данияр печатает", () => { daniyar.emit("typing"); });
  process.exit(0);
}
main();
