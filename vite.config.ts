import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  define: {
    global: {},
  },
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "src") },
  },
  build: {
    target: "esnext",
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id) return;

          if (
            id.includes("/node_modules/@tanstack/") ||
            /\/src\/(?:application|infrastructure\/api|presentation)\/v2\//.test(
              id,
            )
          )
            return "admin-v2";

          if (id.includes("node_modules")) {
            return "vendor";
          }
          if (id.includes("/src/presentation/pages/admin/")) return "admin";
          if (id.includes("/src/presentation/pages/dewan/")) return "dewan";
          if (id.includes("/src/presentation/pages/nilai/")) return "nilai";
          if (
            id.includes("/src/infrastructure/api/") ||
            id.includes("/src/application/")
          )
            return "api";
          if (id.includes("/src/presentation/context/")) return "context";
        },
      },
    },
  },
  server: {
    watch: {
      ignored: ["**/server/**"],
    },
  },
});
