import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { RedButton } from "./RedButton";

// ▸ 1
const red = () => screen.getByRole("button", { name: "Не нажимать" });

test("кнопка на месте", () => {
  render(<RedButton />);
  expect(red()).toBeInTheDocument();
});
// ◂

// ▸ 2
test("не нажали: никто не ругается", () => {
  render(<RedButton />);
  expect(screen.queryByRole("alert")).toBeNull();
});
// ◂

// ▸ 3
test("нажали: ругается", async () => {
  render(<RedButton />);
  await userEvent.click(red());
  expect(screen.getByRole("alert")).toHaveTextContent("Нажали: 1");
});
// ◂

// ▸ 4
test("три раза: обиделась", async () => {
  render(<RedButton />);
  await userEvent.tripleClick(red());
  expect(screen.getByText("Я обиделась")).toBeDisabled();
});
// ◂

// ▸ 5
test("начальник приходит", async () => {
  const fakeFetch = async () => Response.json({ text: "Кто нажал?!" });
  vi.stubGlobal("fetch", vi.fn(fakeFetch));
  render(<RedButton />);
  await userEvent.click(screen.getByText("Позвать начальника"));
  expect(await screen.findByText("Кто нажал?!")).toBeVisible();
});
// ◂
