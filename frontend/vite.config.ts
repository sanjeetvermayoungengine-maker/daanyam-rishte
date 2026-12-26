/// <reference types="vitest" />
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/**
 * iPhones before iOS 16.4 cannot read this one pattern in the PDF maker, and
 * would refuse the whole file. We break words ourselves, so it is never used.
 */
const LOOKBEHIND = "/(?<=[^-]-)(?=[^-])/";
const pdfOnOlderPhones: Plugin = {
  name: "pdf-on-older-phones",
  transform(code, id) {
    return id.includes("@react-pdf/textkit") && code.includes(LOOKBEHIND)
      ? { code: code.replace(LOOKBEHIND, "/(?!)/"), map: null }
      : null;
  }
};

export default defineConfig({
  plugins: [react(), pdfOnOlderPhones],
  server: {
    host: "0.0.0.0",
    port: 5173
  },
  preview: {
    host: "0.0.0.0",
    port: 5173
  },
  cacheDir: "/tmp/vite-cache-frontend",
  test: {
    environment: "node",
    cache: { dir: "/tmp/vitest-cache-frontend" }
  }
});
