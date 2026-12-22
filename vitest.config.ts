import { defineConfig } from "vitest/config";

// Unit tests run on plain Node without the Wasp/Vite app plugins (which would
// require a live DATABASE_URL). Integration tests needing PostgreSQL live
// under tests/integration and are run explicitly (see docs).
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
