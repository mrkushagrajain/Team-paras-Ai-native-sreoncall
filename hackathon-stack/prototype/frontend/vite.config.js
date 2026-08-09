import path from "path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
// Build output goes straight to frontend/dist, which src/server.js serves as static files.
// We build once (and commit dist/) rather than run Vite live in front of a judge — see
// frontend/README.md. `npm run dev` here is a convenience for iterating on components against
// the real running backend (proxying /api to the cli.js dashboard server), never how this ships.
//
// tailwindcss() + the "@/*" alias below exist only to satisfy shadcn's component registry
// (added for the Topology/Command Center UI phase) — components are then reskinned onto this
// app's existing dark/monospace CSS variable tokens in styles.css, not shadcn's default theme.
export default defineConfig({
    plugins: [react(), tailwindcss()],
    resolve: {
        alias: {
            "@": path.resolve(import.meta.dirname, "./src"),
        },
    },
    build: {
        outDir: "dist",
        emptyOutDir: true,
    },
    server: {
        proxy: {
            "/api": "http://localhost:4477",
        },
    },
});
