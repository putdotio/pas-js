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
    overrides: [
      {
        files: ["src/api.ts"],
        rules: {
          "anti-slop/no-unknown-parameters": "off",
          "quality/no-object-parameters": "off",
        },
      },
      {
        files: ["src/client.ts", "src/user.ts"],
        rules: {
          "quality/no-unsafe-dictionary-type": "off",
        },
      },
      {
        files: ["src/cache.ts"],
        rules: {
          "anti-slop/require-safety-comment-for-type-assertion": "off",
          "typescript/no-unsafe-type-assertion": "off",
        },
      },
      {
        files: ["scripts/**"],
        rules: {
          "no-console": "off",
        },
      },
    ],
    rules: {
      "anti-slop/no-runtime-typeof": "off",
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
