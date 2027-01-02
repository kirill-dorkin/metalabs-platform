import { defineConfig } from "vitest/config";
import { Report } from "./report.mts";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"], // без копий, которые npm start кладёт в dist
    reporters: [new Report({ summary: false })],
  },
});
