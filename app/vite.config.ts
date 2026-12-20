import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
	plugins: [react()],
	// Baumbuch: lokal den Nachrichtendienst (dienst/nachrichten.py) erreichen
	server: { proxy: { "/api": "http://127.0.0.1:8095" } },
	preview: { proxy: { "/api": "http://127.0.0.1:8095" } },
});
