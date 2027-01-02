import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, expect, test } from "vitest";
import { AppModule } from "./app.module";
import { CityMap } from "./city-map";
import { OrdersService } from "./orders.service";
import { setupApp } from "./setup";

const good = { pizzaId: 1, count: 1, address: "Чуй 100" };

// сервис с подставной картой
async function service(km: number) {
  const module = await Test.createTestingModule({
    providers: [OrdersService, { provide: CityMap, useValue: { km: () => km } }],
  }).compile();
  return module.get(OrdersService);
}

// Шаг 1
test("пицца и 3 км: 620 сом", async () => {
  const orders = await service(3);
  expect(orders.create(good).sum).toBe(620);
});

// Шаг 2
test("10 км: ещё возим", async () => {
  const orders = await service(10);
  expect(orders.create(good).sum).toBe(900);
});

test("11 км: далеко", async () => {
  const orders = await service(11);
  expect(() => orders.create(good)).toThrow("Слишком далеко");
});

// Шаг 3
let app: INestApplication;
beforeEach(async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = module.createNestApplication();
  setupApp(app);
  await app.init();
});
afterEach(() => app.close());

const http = () => request(app.getHttpServer());
const deliver = () => http().patch("/orders/1/status").set("x-api-key", "scooter").send({ status: "доставлен" });

test("в меню три пиццы", async () => {
  const res = await http().get("/menu").expect(200);
  expect(res.body).toHaveLength(3);
});

// Шаг 4
test("заказ принят", async () => {
  const res = await http().post("/orders").send(good).expect(201);
  expect(res.body.status).toBe("готовим");
});

test("пиццы 99 нет", async () => {
  await http().post("/orders").send({ ...good, pizzaId: 99 }).expect(404);
});

test("без адреса", async () => {
  await http().post("/orders").send({ pizzaId: 1, count: 1 }).expect(400);
});

test("ноль пицц", async () => {
  await http().post("/orders").send({ ...good, count: 0 }).expect(400);
});

// Шаг 5
test("статус без ключа", async () => {
  await http().post("/orders").send(good);
  await http().patch("/orders/1/status").send({ status: "доставлен" }).expect(401);
});

test("статус с ключом", async () => {
  await http().post("/orders").send(good);
  const res = await deliver().expect(200);
  expect(res.body.status).toBe("доставлен");
});

// Шаг 6
test("заказ отменили", async () => {
  await http().post("/orders").send(good);
  await http().delete("/orders/1").expect(200);
  await http().get("/orders/1").expect(404);
});

test("доставленный заказ не отменить", async () => {
  await http().post("/orders").send(good);
  await deliver();
  await http().delete("/orders/1").expect(409);
});

// БОНУС
test("11 км по сети", async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(CityMap).useValue({ km: () => 11 }).compile();
  const far = module.createNestApplication();
  setupApp(far);
  await far.init();
  await request(far.getHttpServer()).post("/orders").send(good).expect(400);
  await far.close();
});
