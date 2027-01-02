import "@testing-library/jest-dom/vitest"; // toBeInTheDocument, toBeDisabled и другие
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(cleanup); // после каждого теста страница снова пустая
