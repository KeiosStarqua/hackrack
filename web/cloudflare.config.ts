import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    "name": "web",
    "compatibilityDate": "2026-11-01",
    "observability": {
      "enabled": true
    },
    "entrypoint": "@tanstack/react-start/server-entry",
    "domains": ["hackrack.taquangkhoi.com"]
  }
});
