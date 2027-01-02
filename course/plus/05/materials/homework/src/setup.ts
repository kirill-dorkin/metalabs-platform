import "@testing-library/jest-dom/vitest"; // toBeInTheDocument, toBeDisabled и другие
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// после каждого теста страница и память браузера снова пустые
afterEach(() => {
  cleanup();
  localStorage.clear();
});
