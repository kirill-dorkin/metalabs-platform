// ═══ Проверка: готовый файл, НЕ трогаем ═══
// npm run check:ws поднимает приложение на свободном порту, подключает зрителей и печатает,
// кто что получил. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import type { AddressInfo } from "node:net";
import { NestFactory } from "@nestjs/core";
import { io, Socket } from "socket.io-client";
import { AppModule } from "./app.module";
import { sensor, settings } from "./sensor";

const inbox = new Map<string, string[]>();
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const show = (data: any) => (data && typeof data === "object" ? data.temp + "° ветер " + data.wind : String(data));

async function main() {
  settings.every = 400;
  const app = await NestFactory.create(AppModule, { logger: ["error"] });
  await app.listen(0);
  const url = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;
  const come = (name: string) => new Promise<Socket>((done) => {
    const socket = io(url, { forceNew: true });
    inbox.set(name, []);
    socket.onAny((event, data) => inbox.get(name)?.push(event + " " + show(data)));
    socket.on("connect", () => done(socket));
  });
  const print = (title: string) => {
    console.log(title);
    for (const [name, got] of inbox) { console.log("  " + name + " ← " + (got.join(", ") || "тишина")); inbox.set(name, []); }
  };
  const before = sensor.reads;
  await wait(600);
  console.log("Зрителей нет, прибор " + (sensor.reads === before ? "выключен" : "работает"));
  const asel = await come("Асель");
  await wait(200);
  print("На связи Асель: сразу последнее показание");
  await wait(800);
  print("Асель ждёт: два показания прибора");
  const daniyar = await come("Данияр");
  await wait(50);
  inbox.set("Асель", []);
  print("На связи Данияр");
  // считаем от ближайшего показания: после него за 1000 мс должны прийти ещё два
  const from = sensor.reads;
  for (let i = 0; i < 100 && sensor.reads === from; i++) await wait(10);
  const start = sensor.reads;
  await wait(1000);
  console.log("Зрителей двое, показаний за 1 секунду: " + (sensor.reads - start));
  for (const name of inbox.keys()) inbox.set(name, []);
  asel.emit("warn", "Сосулька над входом");
  await wait(100);
  for (const [name, got] of inbox) inbox.set(name, got.filter((x) => x.startsWith("warn")));
  print("Асель: warn, Сосулька над входом");
  daniyar.close();
  await wait(100);
  const one = sensor.reads;
  await wait(600);
  console.log("Остался один зритель, прибор " + (sensor.reads > one ? "работает" : "выключен"));
  asel.close();
  await wait(100);
  const none = sensor.reads;
  await wait(600);
  console.log("Никого не осталось, прибор " + (sensor.reads > none ? "работает" : "выключен"));
  process.exit(0);
}
main();
