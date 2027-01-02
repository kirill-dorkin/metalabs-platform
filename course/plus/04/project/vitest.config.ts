import { defineConfig } from "vitest/config";
import { Report } from "./report.ts";

export default defineConfig({
  test: { reporters: [new Report({ summary: false })] },
});
