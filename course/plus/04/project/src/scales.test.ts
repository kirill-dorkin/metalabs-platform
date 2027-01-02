import { describe, expect, test } from "vitest";
import { borsch, cactus, ghost, granny } from "./heroes";
import { ticket, weigh } from "./scales";

// ▸ 1
test("Человек-Кактус весит 70 кг", () => {
  expect(weigh(cactus)).toBe(70);
});
// ◂

// ▸ 2
test("Капитан Борщ едет на грузовом", () => {
  expect(ticket(borsch)).toEqual({
    name: "Капитан Борщ",
    kg: 150,
    lift: "грузовой",
  });
});
// ◂

// ▸ 3
test("Супербабушка летает: весит только плащ", () => {
  expect(weigh(granny)).toBe(3);
});
// ◂

// ▸ 5
describe("Лифт: граница 100 кг", () => {
  const lift = (kg: number) => ticket({ name: "Гость", kg, cape: 0 }).lift;

  test("ровно 100: обычный", () => {
    expect(lift(100)).toBe("обычный");
  });
  test("101: грузовой", () => {
    expect(lift(101)).toBe("грузовой");
  });
});
// ◂

// ▸ 6
test("Невидимку взвесить нельзя", () => {
  expect(() => weigh(ghost)).toThrow("никого не видно");
});
// ◂
