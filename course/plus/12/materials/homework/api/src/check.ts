// ═══ Проверка сервера: готовый файл, НЕ трогаем ═══
// npm run check:ws поднимает приложение на свободном порту, подключает трёх участников торгов
// и печатает, кто что получил. Сравните с «Проверка:» в TASK.ts.
import "reflect-metadata";
import type { AddressInfo } from "node:net";
import { NestFactory } from "@nestjs/core";
import { io, Socket } from "socket.io-client";
import { AppModule } from "./app.module";
import { settings } from "./lot";

const inbox = new Map<string, string[]>();
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const show = (data: any) => (data && typeof data === "object" ? data.price + " " + (data.leader || "ставок нет") : String(data));

async function act(title: string, action: () => unknown, ms = 250) {
  for (const name of inbox.keys()) inbox.set(name, []);
  await action();
  await wait(ms);
  console.log(title);
  for (const [name, got] of inbox) console.log("  " + name + " ← " + (got.sort().join(", ") || "тишина"));
}

async function main() {
  settings.soldAfter = 1500;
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
    let aidana!: Socket, bek!: Socket, mira!: Socket;
    await act("На связи Айдана", async () => { aidana = await come("Айдана"); });
    await act("На связи Бек", async () => { bek = await come("Бек"); });
    await act("На связи Мира", async () => { mira = await come("Мира"); });
    await act("Мира закрывает вкладку", () => { mira.close(); inbox.delete("Мира"); });
    await act("Айдана ставит 600", () => aidana.emit("bid", { name: "Айдана", amount: 600 }));
    await act("Бек ставит 600", () => bek.emit("bid", { name: "Бек", amount: 600 }));
    await act("Бек ставит 601", () => bek.emit("bid", { name: "Бек", amount: 601 }));
    // прошло больше времени, чем пауза от первой ставки: таймер должен считать от последней
    await wait(600);
    await act("Айдана ставит 900", () => aidana.emit("bid", { name: "Айдана", amount: 900 }));
    await act("Прошла секунда", () => undefined, 900);
    await act("Больше ставок нет", () => undefined, 900);
    await act("Бек ставит 5000", () => bek.emit("bid", { name: "Бек", amount: 5000 }));
  } catch {
    console.log("Нет связи с сервером: у класса есть @WebSocketGateway? AuctionGateway стоит в providers?");
  }
  process.exit(0);
}
main();
