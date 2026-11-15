import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * The service-role client bypasses RLS. Only F001 A8 account creation may use it (P3 decision);
 * any other import is a lint error, so a new caller needs an explicit, reviewed change here.
 */
const ADMIN_CLIENT_ALLOWED_FILES = ["lib/supabase/admin-client.ts", "app/api/accounts/route.ts"];
const ADMIN_CLIENT_MESSAGE =
  "The service-role client bypasses RLS: only app/api/accounts/route.ts may import it (see eslint.config.mjs).";

// no-restricted-imports only sees static import / export-from; dynamic import() and require() need selectors.
// "\\x2f" is "/" (esquery regex literals cannot contain a slash). Same pattern as the static rule below.
const ADMIN_CLIENT_SOURCE = "/(^|\\x2f)admin-client(\\.[cm]?[jt]sx?)?$/";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["**/*.{ts,tsx,js,jsx,mjs,cjs,mts,cts}"],
    ignores: ADMIN_CLIENT_ALLOWED_FILES,
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ regex: "(^|/)admin-client(\\.[cm]?[jt]sx?)?$", message: ADMIN_CLIENT_MESSAGE }] },
      ],
      "no-restricted-syntax": [
        "error",
        { selector: `ImportExpression[source.value=${ADMIN_CLIENT_SOURCE}]`, message: ADMIN_CLIENT_MESSAGE },
        {
          selector: `CallExpression[callee.name='require'][arguments.0.value=${ADMIN_CLIENT_SOURCE}]`,
          message: ADMIN_CLIENT_MESSAGE,
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
