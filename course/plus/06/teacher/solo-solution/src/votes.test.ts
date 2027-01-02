import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, expect, test } from "vitest";
import { AppModule } from "./app.module";
import { Clock } from "./clock";
import { setupApp } from "./setup";
import { VotesService } from "./votes.service";

// сервис, у которого часы показывают нужный час
async function at(hour: number) {
  const module = await Test.createTestingModule({
    providers: [VotesService, { provide: Clock, useValue: { hour: () => hour } }],
  }).compile();
  return module.get(VotesService);
}

// Шаг 1
test("в полдень голос принят", async () => {
  const votes = await at(12);
  expect(votes.vote("Плов")).toEqual({ name: "Плов", votes: 1 });
});

// Шаг 2
test("в 18 часов закрыто", async () => {
  const votes = await at(18);
  expect(() => votes.vote("Плов")).toThrow("Голосование закрыто");
});

// Шаг 3
let app: INestApplication;
beforeEach(async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(Clock).useValue({ hour: () => 12 })
    .compile();
  app = module.createNestApplication();
  setupApp(app);
  await app.init();
});
afterEach(() => app.close());

const vote = (name: string) => request(app.getHttpServer()).post("/votes").send({ name });

test("голос за Айран", async () => {
  await vote("Айран").expect(201);
});

test("Шарика в списке нет", async () => {
  await vote("Шарик").expect(404);
});

// Шаг 4
test("впереди Айран", async () => {
  await vote("Айран");
  await vote("Айран");
  await vote("Плов");
  await request(app.getHttpServer()).get("/votes/winner").expect(200, { name: "Айран", votes: 2 });
});
