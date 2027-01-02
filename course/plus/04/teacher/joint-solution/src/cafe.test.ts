import { describe, expect, test } from "vitest";
import { change, discount, happyHour, makeOrder, total } from "./cafe";

test("три капучино", () => {
  expect(total(150, 3)).toBe(450);
});

test("заказ целиком", () => {
  expect(makeOrder("капучино", 180, 2)).toEqual({ drink: "капучино", count: 2, sum: 360 });
});

describe("Скидка", () => {
  test("999 сом: скидки нет", () => {
    expect(discount(999)).toBe(0);
  });
  test("ровно 1000 сом: скидка 100", () => {
    expect(discount(1000)).toBe(100);
  });
  test("0 сом: скидки нет", () => {
    expect(discount(0)).toBe(0);
  });
});

test("сдача 50 сом", () => {
  expect(change(450, 500)).toBe(50);
});

test("не хватает денег", () => {
  expect(() => change(450, 400)).toThrow("Не хватает 50 сом");
});

describe("Счастливый час", () => {
  test("14 часов: полная цена", () => {
    expect(happyHour(200, 14)).toBe(200);
  });
  test("15 часов: полцены", () => {
    expect(happyHour(200, 15)).toBe(100);
  });
  test("16 часов: полцены", () => {
    expect(happyHour(200, 16)).toBe(100);
  });
  test("17 часов: снова полная", () => {
    expect(happyHour(200, 17)).toBe(200);
  });
});

// БОНУС
test("дробные числа", () => {
  expect(total(0.1, 3)).toBeCloseTo(0.3);
});
