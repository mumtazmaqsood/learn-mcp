import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";

// Cloudflare's Vite plugin builds the Worker; it reads cloudflare.config.ts.
export default defineConfig({
  plugins: [cloudflare()],
});
