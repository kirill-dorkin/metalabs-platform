import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { AppModule } from "./app.module";
import { Bank } from "./bank";
import { CinemaService } from "./cinema.service";
import { setupApp } from "./setup";

// зал с подставным банком
async function hall(bankSays: boolean) {
  const module = await Test.createTestingModule({
    providers: [CinemaService, { provide: Bank, useValue: { pay: () => bankSays } }],
  }).compile();
  return module.get(CinemaService);
}

describe("Продажа билета", () => {
  // Шаг 1
  test("билет куплен", async () => {
    const cinema = await hall(true);
    expect(cinema.buy(3)).toEqual({ seat: 3, price: 300 });
  });

  // Шаг 2
  test("банк отказал: место свободно", async () => {
    const cinema = await hall(false);
    expect(() => cinema.buy(3)).toThrow("Банк отказал");
    expect(cinema.free()).toContain(3);
  });
});

describe("Сервер", () => {
  let app: INestApplication;

  // Шаг 3
  beforeEach(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    setupApp(app);
    await app.init();
  });
  afterEach(() => app.close());

  const buy = (seat: unknown) => request(app.getHttpServer()).post("/tickets").send({ seat });

  test("свободные места", async () => {
    await request(app.getHttpServer()).get("/seats").expect(200, [1, 2, 3, 4, 5]);
  });

  // Шаг 4
  test("места 99 нет", async () => {
    await buy(99).expect(404);
  });

  test("место это число", async () => {
    await buy("третье").expect(400);
  });

  // Шаг 5
  test("одно место дважды не продать", async () => {
    await buy(3).expect(201);
    await buy(3).expect(409);
  });

  test("новый сервер: место 3 снова свободно", async () => {
    await buy(3).expect(201);
  });
});

// БОНУС
test("банк отказал по сети", async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(Bank).useValue({ pay: () => false }).compile();
  const app = module.createNestApplication();
  setupApp(app);
  await app.init();
  await request(app.getHttpServer()).post("/tickets").send({ seat: 1 }).expect(402);
  await app.close();
});
