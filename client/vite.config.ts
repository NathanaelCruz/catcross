/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Configuração do Vitest (testes).
  test: {
    environment: "jsdom", // simula o navegador (DOM) nos testes
    globals: true, // usar describe/it/expect sem importar
    setupFiles: "./src/test/setup.ts",
  },
});
