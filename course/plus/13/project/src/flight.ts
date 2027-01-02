// Готовый файл: короткий полёт. npm run flight поднимает сервер на свободном порту, подключает экипаж,
// печатает, что получил каждый, и выключает сервер
import "reflect-metadata";
import type { AddressInfo } from "node:net";
import { NestFactory } from "@nestjs/core";
import { io, Socket } from "socket.io-client";
import { AppModule } from "./app.module";

const inbox = new Map<string, string[]>();
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const line = (m: any) => (m?.from ? m.from + ": " + m.text : String(m));
const show = (data: any) => (Array.isArray(data) ? "[" + data.map(line).join(", ") + "]" : line(data));

// действие, пауза, и что за это время получил каждый
async function act(title: string, action: () => unknown) {
  for (const name of inbox.keys()) inbox.set(name, []);
  await action();
  await wait(250);
  console.log("\n" + title);
  for (const [name, got] of inbox) console.log("  " + name.padEnd(7) + "← " + (got.join(" | ") || "тишина"));
}

async function main() {
  const app = await NestFactory.create(AppModule, { logger: ["error"] });
  await app.listen(0);
  const url = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;
  const come = async (name: string, token: string) => {
    const socket = io(url, { auth: { token }, forceNew: true });
    inbox.set(name, []);
    socket.onAny((event, data) => inbox.get(name)?.push(event + " " + show(data)));
    socket.on("disconnect", (why) => { if (why === "io server disconnect") inbox.get(name)?.push("сервер закрыл связь"); });
    await wait(150);
    return socket;
  };
  // третье значение emit это функция: её вызовет ответ сервера
  const send = async (name: string, socket: Socket, event: string, data: unknown) => {
    socket.emit(event, data, (answer: string) => inbox.get(name)?.push("ответ: " + answer));
    await wait(100);
  };

  let aidai!: Socket, timur!: Socket, nurlan!: Socket;
  await act("Подключается экипаж, а с ним чужой с токеном X-000", async () => {
    aidai = await come("Айдай", "A-101");
    timur = await come("Тимур", "T-202");
    nurlan = await come("Нурлан", "N-303");
    await come("Чужой", "X-000");
  });
  inbox.delete("Чужой");
  await act("Айдай и Нурлан идут на мостик, Тимур к двигателям", async () => {
    await send("Айдай", aidai, "enter", "мостик");
    await send("Нурлан", nurlan, "enter", "мостик");
    await send("Тимур", timur, "enter", "двигатели");
  });
  await act("Айдай пишет: Курс на Луну", () => send("Айдай", aidai, "say", "Курс на Луну"));
  await act("Тимур пишет: Двигатели греются", () => send("Тимур", timur, "say", "Двигатели греются"));
  await act("Тимур отправляет одни пробелы", () => send("Тимур", timur, "say", "   "));
  await act("Нурлан теряет связь", () => nurlan.close());
  await act("Нурлан снова на мостике", async () => {
    nurlan = await come("Нурлан", "N-303");
    await send("Нурлан", nurlan, "enter", "мостик");
  });
  await act("Тимур нажимает «Тревога»", () => send("Тимур", timur, "alarm", ""));
  await act("Айдай нажимает «Тревога»", () => send("Айдай", aidai, "alarm", ""));

  for (const socket of [aidai, timur, nurlan]) socket.close();
  await app.close();
  process.exit(0);
}
main();
