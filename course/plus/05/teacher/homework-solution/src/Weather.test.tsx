import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { Weather } from "./Weather";

// набрать город и нажать кнопку
async function ask(city: string) {
  render(<Weather />);
  await userEvent.type(screen.getByLabelText("Город"), city);
  await userEvent.click(screen.getByRole("button", { name: "Показать" }));
}

// Шаг 1
test("поле пустое, кнопка выключена", () => {
  render(<Weather />);
  expect(screen.getByLabelText("Город")).toHaveValue("");
  expect(screen.getByRole("button", { name: "Показать" })).toBeDisabled();
});

// Шаг 2
test("набрали город: кнопка включилась", async () => {
  render(<Weather />);
  await userEvent.type(screen.getByLabelText("Город"), "Ош");
  expect(screen.getByRole("button", { name: "Показать" })).toBeEnabled();
});

// Шаг 3
test("погода в Оше", async () => {
  const fakeFetch = vi.fn(async () => Response.json({ temp: 24 }));
  vi.stubGlobal("fetch", fakeFetch);
  await ask("Ош");
  expect(await screen.findByText("Ош: 24°")).toBeInTheDocument();
  expect(fakeFetch).toHaveBeenCalledWith("/api/weather?city=Ош");
});

// Шаг 4
test("404: город не найден", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })));
  await ask("Атлантида");
  expect(await screen.findByText("Город не найден")).toBeInTheDocument();
});

test("500: сервер не отвечает", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 500 })));
  await ask("Ош");
  expect(await screen.findByText("Сервер не отвечает")).toBeInTheDocument();
});

// Шаг 5
test("нет связи", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Failed to fetch"); }));
  await ask("Ош");
  expect(await screen.findByText("Нет связи с сервером")).toBeInTheDocument();
});

// Шаг 6
test("город сохранился", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ temp: 24 })));
  await ask("Ош");
  await screen.findByText("Ош: 24°");
  expect(localStorage.getItem("city")).toBe("Ош");
});

test("сохранённый город уже в поле", () => {
  localStorage.setItem("city", "Нарын");
  render(<Weather />);
  expect(screen.getByLabelText("Город")).toHaveValue("Нарын");
});

// БОНУС
test("пока ждём: загрузка", async () => {
  vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
  await ask("Ош");
  expect(screen.getByText("Загрузка...")).toBeInTheDocument();
});
