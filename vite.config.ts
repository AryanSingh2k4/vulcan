import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  clearScreen: false,
  server: {
    port: 5173,
    strictPort: true,
    watch: {
      ignored: ["**/.vulcan-engine-test/**", "**/src-tauri/target/**", "**/website/**"],
    },
  },
  envPrefix: ["VITE_", "TAURI_"],
})
