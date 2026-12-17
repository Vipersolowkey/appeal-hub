import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    testTimeout: 120000,
    hookTimeout: 180000,
    fileParallelism: false,
  },
});
