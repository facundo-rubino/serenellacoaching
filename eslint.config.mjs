import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Files where Next.js (or a tool) requires a default export.
const defaultExportFiles = [
  "src/app/**/{page,layout,not-found,error,global-error,loading,template,default}.tsx",
  "src/app/**/{sitemap,robots,manifest}.ts",
  "*.config.{mjs,mts,ts,js}",
  "eslint.config.mjs",
];

const deepFeatureImport = "Import a feature through its index: @/features/<name>.";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "next-env.d.ts",
  ]),
  {
    linterOptions: { reportUnusedDisableDirectives: "error" },
    rules: {
      eqeqeq: ["error", "always", { null: "ignore" }],
      "no-console": ["error", { allow: ["error"] }],
      "react/no-danger": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none" },
      ],
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-expect-error": "allow-with-description" },
      ],
      "no-restricted-exports": [
        "error",
        {
          restrictDefaultExports: {
            direct: true,
            named: true,
            defaultFrom: true,
            namedFrom: true,
            namespaceFrom: true,
          },
        },
      ],
    },
  },
  {
    files: defaultExportFiles,
    rules: { "no-restricted-exports": "off" },
  },
  // Layers (spec 008): app composes features, features talk to each other only through
  // their index.ts, shared never depends on features. If a rule fires, move the code.
  {
    files: ["src/app/(public)/**", "src/app/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/features/*/**"], message: deepFeatureImport },
            {
              group: ["@/shared/supabase/**", "@supabase/*"],
              message: "Routes read data through a feature.",
            },
            { group: ["@/lib/**"], message: "The public site does not use the admin's lib/." },
            {
              group: ["@/features/admin-*"],
              message: "Admin features (client data) never reach a public route.",
            },
          ],
        },
      ],
    },
  },
  {
    // The admin's routes (spec 009): same as the public ones; only the WhatsApp integration in
    // lib/ is allowed (the panel shows whether it is connected).
    files: ["src/app/admin/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/features/*/**"], message: deepFeatureImport },
            {
              group: ["@/shared/supabase/**", "@supabase/*"],
              message: "Routes read data through a feature.",
            },
            {
              group: ["@/lib/*", "!@/lib/whatsapp", "@/lib/*/**", "!@/lib/whatsapp/cloud"],
              message: "Admin routes compose features.",
            },
            { group: ["*.module.scss"], message: "Admin screens are styled inside their feature." },
          ],
        },
      ],
    },
  },
  {
    files: ["src/features/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/features/*/**"], message: deepFeatureImport },
            {
              group: ["../../**"],
              message: "Do not reach into another feature with relative paths.",
            },
            {
              group: ["@/app/**", "@/lib/**"],
              message: "Features do not depend on routes or the admin's lib/.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/shared/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/features/**", "@/app/**", "@/lib/**"],
              message: "shared/ must not depend on features, routes or lib/.",
            },
          ],
        },
      ],
    },
  },
  {
    // One component per file, small enough to read in one screen (see spec 008).
    files: ["src/features/*/ui/**/*.tsx", "src/shared/ui/**/*.tsx"],
    rules: { "max-lines": ["error", { max: 200, skipBlankLines: true, skipComments: true }] },
  },
  {
    // CLI scripts report to the terminal.
    files: ["scripts/**", "e2e/**"],
    rules: { "no-console": "off" },
  },
]);
