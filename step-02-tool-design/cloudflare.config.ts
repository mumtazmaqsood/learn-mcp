import { bindings, defineConfig } from "cf/config";

// The typed config for this step's Worker. The Cloudflare CLI (cf) reads it to
// run (cf dev), build and deploy (cf deploy) the Worker, and to generate types
// (cf workers types).
export default defineConfig({
  worker: {
    name: "learn-mcp-step-02",
    // Today's date in UTC when the step was created. It fixes which runtime
    // behaviour the Worker gets, so a later Cloudflare change can't break it.
    // No nodejs_compat flag: Node.js compatibility is on by default from 2026-08-04.
    compatibilityDate: "2026-12-12",
    entrypoint: "src/index.ts",
    observability: { enabled: true },
    env: {
      // The notes live in Workers KV, a store every copy of the Worker can read.
      // Paste the namespace ID that `cf kv namespaces create learn-mcp-step-02-notes`
      // prints. Local dev and tests use a local copy, so they work without it.
      NOTES: bindings.kv({ id: "cb2d8d528bf841fe94c72e7839929c60" }),
    },
  },
});
