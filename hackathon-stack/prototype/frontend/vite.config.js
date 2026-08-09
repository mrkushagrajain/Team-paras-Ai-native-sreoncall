import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// Build output goes straight to frontend/dist, which src/server.js serves as static files.
// We build once (and commit dist/) rather than run Vite live in front of a judge — see
// frontend/README.md. `npm run dev` here is a convenience for iterating on components against
// the real running backend (proxying /api to the cli.js dashboard server), never how this ships.
export default defineConfig({
    plugins: [react()],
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
