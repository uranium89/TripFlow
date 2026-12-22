import js from "@eslint/js";
import eslintPrettier from "eslint-config-prettier/flat";
import eslintReact from "eslint-plugin-react";
import { defineConfig } from "eslint/config";
import globals from "globals";
import security from "eslint-plugin-security";
import eslintTypescript from "typescript-eslint";

export default defineConfig([
  { ignores: [".wasp/**", "node_modules/**", "dist/**"] },
  { files: ["**/*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"], plugins: { js }, extends: ["js/recommended"] },
  { files: ["**/*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"], languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  eslintTypescript.configs.recommended,
  eslintReact.configs.flat.recommended,
  eslintReact.configs.flat['jsx-runtime'],
  eslintPrettier,
  // SAST (shift-left, #12): security rules as errors. `detect-object-injection`
  // stays a warning (high false-positive rate on typed code); all other
  // recommended security rules fail the build.
  security.configs.recommended,
  {
    files: ["**/*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
    rules: {
      "security/detect-eval-with-expression": "error",
      "security/detect-non-literal-regexp": "error",
      "security/detect-non-literal-require": "error",
      "security/detect-child-process": "error",
      "security/detect-possible-timing-attacks": "error",
      "security/detect-pseudoRandomBytes": "error",
      "security/detect-buffer-noassert": "error",
      "security/detect-object-injection": "warn",
    },
  },
  // Overrides:
  {
    // `@typescript-eslint/no-require-imports` is enabled by default in `typescript-eslint/recommended` config.
    // This allows us to use `require` syntax in CJS files.
    files: ["**/*.{cjs,cts}"],
    rules: {
      "@typescript-eslint/no-require-imports": ["off"]
    }
  }
]);
