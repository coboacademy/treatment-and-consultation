import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import pluginReact from "eslint-plugin-react";
import pluginReactHooks from "eslint-plugin-react-hooks";
import { defineConfig } from "eslint/config";

const TOOL_DIRECTIVE = /^\s*(eslint-|@ts-expect-error|\/\s*<reference )/;

const noComments = {
  meta: {
    type: "suggestion",
    schema: [],
    messages: { found: "Comments are not allowed. Use a clear name instead." },
  },
  create: ({ sourceCode, report }) => ({
    Program: () => {
      sourceCode
        .getAllComments()
        .filter(({ value }) => !TOOL_DIRECTIVE.test(value))
        .forEach(({ loc }) => report({ loc, messageId: "found" }));
    },
  }),
};

export default defineConfig([
  {
    files: ["**/*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
    plugins: { js },
    extends: ["js/recommended"],
    languageOptions: { globals: globals.browser },
  },
  tseslint.configs.recommended,
  pluginReact.configs.flat.recommended,
  {
    files: ["**/*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
    plugins: {
      "react-hooks": pluginReactHooks,
      local: { rules: { "no-comments": noComments } },
    },
    rules: {
      "local/no-comments": "error",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
    },
  },
  {
    settings: {
      react: {
        version: '19.2',
      },
    },
    rules: {
      indent: ["error", 2, { SwitchCase: 1 }],
      "@typescript-eslint/no-explicit-any": "off",
      "react/react-in-jsx-scope": "off",
      "react/jsx-uses-react": "off",
    },
  },
]);
