import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // In CI, VITE_BASE_URL is set to "/<repo-name>/" for GitHub Pages sub-path hosting.
  // Locally it falls back to "/" so dev server works unchanged.
  base: process.env.VITE_BASE_URL ?? '/',
  plugins: [react(), tailwindcss()],
  server: {
    port: 3000,
    open: true
  }
})
