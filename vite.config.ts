import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig(({ isSsrBuild }) => ({
  base: "/",
  // The build-time render (src/prerender.tsx) needs no copy of the static files.
  publicDir: isSsrBuild ? false : "static",
  plugins: [react()],
  build: {
    manifest: true,
  },
  // Same worker format in dev and build (the worker is started with type "module").
  worker: {
    format: "es",
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.{ts,tsx}"],
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    css: true
  }
}));
