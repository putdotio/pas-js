import uinaf, { env, ignorePatterns } from "@uinaf/oxlint-config/vite-plus";
import { defineConfig } from "vite-plus";

const coverageConfig = {
  exclude: ["src/**/*.spec.*", "dist/**", "coverage/**"],
  include: ["src/**/*.ts"],
  provider: "v8",
  reporter: ["text", "lcov"],
} as const;

export default defineConfig({
  lint: {
    env,
    extends: [uinaf],
    ignorePatterns,
    rules: {
      "@typescript-eslint/array-type": "off",
      "anti-slop/no-runtime-typeof": "off",
      "anti-slop/no-unknown-parameters": "off",
      "anti-slop/require-readable-spacing": "off",
      "anti-slop/require-safety-comment-for-type-assertion": "off",
      curly: "off",
      "import/consistent-type-specifier-style": "off",
      "no-console": "off",
      "no-promise-executor-return": "off",
      "quality/no-object-parameters": "off",
      "quality/no-unsafe-dictionary-type": "off",
      "typescript/no-unnecessary-type-assertion": "off",
      "typescript/no-unsafe-type-assertion": "off",
      "uinaf/no-comments": "off",
    },
  },
  pack: {
    clean: true,
    dts: true,
    entry: ["src/index.ts"],
    format: ["esm", "cjs"],
    outDir: "dist",
    platform: "neutral",
    sourcemap: true,
  },
  staged: {
    "*.{js,ts,tsx,mjs,cjs,mts,cts}": "vp check --fix",
  },
  test: {
    coverage: coverageConfig,
    environment: "jsdom",
    environmentOptions: {
      jsdom: {
        url: "https://app.put.io/",
      },
    },
    include: ["src/**/*.spec.ts"],
  },
});
