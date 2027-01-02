// Готовый файл: три гостя заходят на вечеринку. npm run guests поднимает сервер на свободном порту,
// печатает, что получил каждый, и выключает сервер
import "reflect-metadata";
import type { AddressInfo } from "node:net";
import { NestFactory } from "@nestjs/core";
import { io, Socket } from "socket.io-client";
import { AppModule } from "./app.module";

const inbox = new Map<string, string[]>();
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

// действие, пауза, и что за это время получил каждый
async function act(title: string, action: () => unknown, ms = 300) {
  for (const name of inbox.keys()) inbox.set(name, []);
  await action();
  await wait(ms);
  console.log("\n" + title);
  for (const [name, got] of inbox) console.log("  " + name.padEnd(7) + "← " + (got.join(", ") || "тишина"));
}

async function main() {
  const app = await NestFactory.create(AppModule, { logger: ["error"] });
  await app.listen(0);
  const url = "http://localhost:" + (app.getHttpServer().address() as AddressInfo).port;
  const come = (name: string) => new Promise<Socket>((done) => {
    const socket = io(url, { forceNew: true });
    inbox.set(name, []);
    socket.onAny((event, data) => inbox.get(name)?.push(event + " " + data));
    socket.on("connect", () => done(socket));
  });

  let aidana!: Socket, bekzat!: Socket, nurai!: Socket;
  await act("На связи Айдана", async () => { aidana = await come("Айдана"); });
  await act("На связи Бекзат", async () => { bekzat = await come("Бекзат"); });
  await act("На связи Нурай", async () => { nurai = await come("Нурай"); });
  await act("Айдана нажимает «Танцую»", () => aidana.emit("dance", "лунная походка"));
  await act("Бекзат нажимает «Помахать»", () => bekzat.emit("hello", "Бекзат"));
  await act("Нурай нажимает «Дроп»", () => nurai.emit("drop"), 4500);
  await act("Нурай закрывает вкладку", () => { nurai.close(); inbox.delete("Нурай"); });

  aidana.close();
  bekzat.close();
  await app.close();
}
main();
