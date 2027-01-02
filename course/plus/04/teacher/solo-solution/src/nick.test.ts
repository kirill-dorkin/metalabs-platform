import { expect, test } from "vitest";
import { makeNick } from "./nick";

test("маленькие буквы", () => {
  expect(makeNick("Айбек")).toBe("айбек");
});

test("каждый пробел становится _", () => {
  expect(makeNick("Кот И Пёс")).toBe("кот_и_пёс");
});

test("ровно 12 знаков: ник целый", () => {
  expect(makeNick("Снежныйбарс1")).toBe("снежныйбарс1");
});

test("13 знаков: лишнее обрезано", () => {
  expect(makeNick("Снежныйбарс12")).toBe("снежныйбарс1");
});

test("одни пробелы: ошибка", () => {
  expect(() => makeNick("   ")).toThrow("Имя пустое");
});
