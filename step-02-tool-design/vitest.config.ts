import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// Runs the tests inside the Workers runtime (workerd), using cloudflare.config.ts.
export default defineConfig({
  plugins: [cloudflareTest({ config: true })],
});
