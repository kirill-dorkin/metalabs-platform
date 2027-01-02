import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { Capital } from "./Capital";

// Шаг 1
test("три варианта, ответа ещё нет", () => {
  render(<Capital />);
  expect(screen.getAllByRole("button")).toHaveLength(3);
  expect(screen.queryByText("Верно!")).toBeNull();
});

// Шаг 2
test("верный ответ", async () => {
  render(<Capital />);
  await userEvent.click(screen.getByRole("button", { name: "Бишкек" }));
  expect(screen.getByText("Верно!")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Ош" })).toBeDisabled();
});

// Шаг 3
test("неверный ответ поменять нельзя", async () => {
  render(<Capital />);
  await userEvent.click(screen.getByRole("button", { name: "Ош" }));
  expect(screen.getByText("Нет, это Бишкек")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Бишкек" })).toBeDisabled();
});

// Шаг 4
test("ещё раз", async () => {
  render(<Capital />);
  await userEvent.click(screen.getByRole("button", { name: "Ош" }));
  await userEvent.click(screen.getByRole("button", { name: "Ещё раз" }));
  expect(screen.queryByText("Нет, это Бишкек")).toBeNull();
  expect(screen.getByRole("button", { name: "Бишкек" })).toBeEnabled();
});
