import { describe, expect, test } from "vitest";
import { canRide, dayReport, price, receipt } from "./ride";

test("10 минут: 100 сом", () => {
  expect(price(10)).toBe(100);
});

test("чек целиком", () => {
  expect(receipt("Айпери", 10)).toEqual({
    rider: "Айпери",
    minutes: 10,
    sum: 100,
    thanks: "Спасибо, Айпери!",
  });
});

describe("Долгая поездка", () => {
  test("59 минут: без скидки", () => {
    expect(price(59)).toBe(443);
  });
  test("60 минут: скидка 20%", () => {
    expect(price(60)).toBe(360);
  });
});

describe("Неправильные минуты", () => {
  test("0 минут: ошибка", () => {
    expect(() => price(0)).toThrow("Минут должно быть больше нуля");
  });
  test("-5 минут: ошибка", () => {
    expect(() => price(-5)).toThrow("Минут должно быть больше нуля");
  });
});

describe("Кому дать самокат", () => {
  test("16 лет и 20%: можно", () => {
    expect(canRide(16, 20)).toBe(true);
  });
  test("15 лет и 100%: нельзя", () => {
    expect(canRide(15, 100)).toBe(false);
  });
  test("30 лет и 19%: нельзя", () => {
    expect(canRide(30, 19)).toBe(false);
  });
  test("40 лет и 90%: можно", () => {
    expect(canRide(40, 90)).toBe(true);
  });
});

describe("Отчёт за день", () => {
  test("две поездки", () => {
    expect(dayReport([10, 60])).toEqual({ count: 2, sum: 460 });
  });
  test("поездок не было", () => {
    expect(dayReport([])).toEqual({ count: 0, sum: 0 });
  });
});

// БОНУС
test.each([[1, 37], [10, 100], [59, 443], [60, 360]])("%i минут: %i сом", (minutes, sum) => {
  expect(price(minutes)).toBe(sum);
});
