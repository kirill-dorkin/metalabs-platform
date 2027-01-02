import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"], // без копий, которые npm start кладёт в dist
  },
});
