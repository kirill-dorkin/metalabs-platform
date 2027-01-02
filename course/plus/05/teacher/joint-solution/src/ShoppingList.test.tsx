import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { ShoppingList } from "./ShoppingList";

// Шаг 1
test("пустой список", () => {
  render(<ShoppingList />);
  expect(screen.getByRole("heading", { name: "Список покупок" })).toBeInTheDocument();
  expect(screen.getByText("Пока пусто")).toBeInTheDocument();
});

// Шаг 2
test("добавили молоко", async () => {
  render(<ShoppingList />);
  await userEvent.type(screen.getByLabelText("Что купить"), "Молоко");
  await userEvent.click(screen.getByRole("button", { name: "Добавить" }));
  expect(screen.getByText("Молоко")).toBeInTheDocument();
  expect(screen.queryByText("Пока пусто")).toBeNull();
});

// Шаг 3
test("одни пробелы не добавляются", async () => {
  render(<ShoppingList />);
  await userEvent.type(screen.getByLabelText("Что купить"), "   ");
  await userEvent.click(screen.getByRole("button", { name: "Добавить" }));
  expect(screen.getByText("Пока пусто")).toBeInTheDocument();
});

// Шаг 4
test("список друга", async () => {
  const fakeFetch = vi.fn(async () => Response.json(["Хлеб", "Айран"]));
  vi.stubGlobal("fetch", fakeFetch);
  render(<ShoppingList />);
  await userEvent.click(screen.getByRole("button", { name: "Взять список друга" }));
  expect(await screen.findByText("Айран")).toBeInTheDocument();
  expect(fakeFetch).toHaveBeenCalledWith("/friend.json");
});

// Шаг 5
test("сервер сломался", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 500 })));
  render(<ShoppingList />);
  await userEvent.click(screen.getByRole("button", { name: "Взять список друга" }));
  expect(await screen.findByText("Не получилось, попробуйте позже")).toBeInTheDocument();
});

// БОНУС
test("купили: исчезло из списка", async () => {
  render(<ShoppingList />);
  await userEvent.type(screen.getByLabelText("Что купить"), "Молоко");
  await userEvent.click(screen.getByRole("button", { name: "Добавить" }));
  await userEvent.click(screen.getByRole("button", { name: "Купили" }));
  expect(screen.queryByText("Молоко")).toBeNull();
});
