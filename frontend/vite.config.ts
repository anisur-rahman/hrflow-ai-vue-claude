import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
    plugins: [vue()],

    server: {
        // Falls back to the next free port if 5173 is taken.
        port: 5173,

        proxy: {
            "/api": {
                // 127.0.0.1, not localhost: the backend listens on IPv4 only.
                target: "http://127.0.0.1:3000",
                changeOrigin: true
            }
        }
    }
});
