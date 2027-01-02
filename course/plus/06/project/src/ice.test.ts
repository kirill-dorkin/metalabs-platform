import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, expect, test } from "vitest";
import { AppModule } from "./app.module";
import { Freezer } from "./freezer";
import { IceService } from "./ice.service";

// ▸ 1
test("жара: вместо рожка лужа", async () => {
  const heat = { provide: Freezer, useValue: { temperature: () => 30 } };
  const module = await Test.createTestingModule({
    providers: [IceService, heat],
  }).compile();
  expect(module.get(IceService).buy(1).state).toBe("лужа");
});
// ◂

let app: INestApplication;
const http = () => request(app.getHttpServer());

// новый автомат целиком: включён и готов к запросам
async function start() {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  return module.createNestApplication().init();
}

// ▸ 2
beforeEach(async () => {
  app = await start();
});
afterEach(() => app.close());

test("пломбир: рожок", async () => {
  const cone = { name: "Пломбир", state: "рожок" };
  await http().post("/ice/1/buy").expect(201, cone);
});
// ◂

// ▸ 3
test("вкус 99 и вкус банан", async () => {
  await http().post("/ice/99/buy").expect(404);
  await http().post("/ice/банан/buy").expect(400);
});
// ◂

// ▸ 4
test("заправляет только мастер", async () => {
  const ice = { name: "Дыня" };
  await http().post("/ice").send(ice).expect(401);
  await http().post("/ice").set("x-api-key", "holod")
    .send(ice).expect(201);
});
// ◂

// ▸ 5
test("фисташка одна", async () => {
  await http().post("/ice/2/buy").expect(201);
  await http().post("/ice/2/buy").expect(409);
});

test("новый тест: фисташка снова есть", async () => {
  await http().post("/ice/2/buy").expect(201);
});
// ◂
