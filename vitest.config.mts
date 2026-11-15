import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import { defineConfig } from "vitest/config";

/**
 * - tests/api  (`npm run test:api`): fetch against a RUNNING app at TEST_BASE_URL (default
 *   http://localhost:3000; can be the Vercel URL). No mocks of Supabase or cookies; every request
 *   is rejected before any write.
 * - tests/unit (`npm run test:unit`): pure functions only.
 * Files run one after another to keep the demo Auth rate limit calm.
 */

/** TEST_* and DEMO_* from .env.local only, so the service-role key never reaches the test process. */
function readTestEnv(): Record<string, string> {
  const file = path.resolve(import.meta.dirname, ".env.local");
  if (!existsSync(file)) return {};
  const parsed = parseEnv(readFileSync(file, "utf8"));
  return Object.fromEntries(
    Object.entries(parsed).filter((entry): entry is [string, string] => /^(TEST|DEMO)_/.test(entry[0]) && typeof entry[1] === "string"),
  );
}

const fileEnv = readTestEnv();

export default defineConfig({
  resolve: { alias: { "@": import.meta.dirname } },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    env: {
      ...fileEnv,
      // A value set in the shell wins over .env.local; empty means the local default.
      DEMO_PASSWORD: process.env.DEMO_PASSWORD || fileEnv.DEMO_PASSWORD || "",
      TEST_BASE_URL: process.env.TEST_BASE_URL || fileEnv.TEST_BASE_URL || "http://localhost:3000",
    },
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
