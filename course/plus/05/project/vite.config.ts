import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { Report } from "./report.ts";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom", // страница без браузера
    setupFiles: "./src/setup.ts", // выполняется перед тестами
    unstubGlobals: true, // после каждого теста fetch снова настоящий
    reporters: [new Report({ summary: false })],
  },
});
